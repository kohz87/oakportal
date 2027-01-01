import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { FAKE_ACCOUNT_ID, FAKE_PASSWORD, FAKE_PDF_FILENAME, FAKE_USERNAME } from "./fake-account";
import { FAKE_DEFAULTS } from "./fake-defaults";
import type { FakeEvent, FakeOptions, FakeSearch, FakeSentroweb } from "./fake-sentroweb-types";
import { fixtureText } from "./fixture-text";
import { readSent } from "./read-sent";
import { searchPage } from "./search-page";

type Route = (request: IncomingMessage, response: ServerResponse, url: URL) => void | Promise<void>;

// A Sentroweb of our own on this computer, made of its recorded pages. It writes down every call, and every press on what the check must never touch: the monitoring, "false match", Save and Cancel of a result.
export async function startFakeSentroweb(overrides: Partial<FakeOptions> = {}): Promise<FakeSentroweb> {
  const options: FakeOptions = { ...FAKE_DEFAULTS, ...overrides };
  const events: FakeEvent[] = [];
  const searches: FakeSearch[] = [];
  const searched = new Set<string>();
  let mainRequests = 0;

  const hasSession = (request: IncomingMessage) => /(?:^|;\s*)sw_session=ok/.test(request.headers.cookie ?? "");
  const html = (response: ServerResponse, body: string) => void response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(body);
  const json = (response: ServerResponse, body: unknown, status = 200, headers: Record<string, string> = {}) => void response.writeHead(status, { "content-type": "application/json", ...headers }).end(JSON.stringify(body));
  const queryOf = async (request: IncomingMessage) => ((await readSent(request)).queries as Record<string, unknown>[])[0]!;

  const routes: Record<string, Route> = {
    "GET /SentroWeb/login": (_, response) => html(response, fixtureText("login-page.html").replace("<!--FORM-->", fixtureText("login-form.html"))),
    "GET /SentroWeb/main": (request, response) => {
      events.push({ type: "main-page" });
      const isExpired = options.expireSessionOnMainRequest === ++mainRequests;
      if (hasSession(request) && !isExpired) return html(response, searchPage(options));
      response.writeHead(302, { location: "/SentroWeb/login", ...(isExpired ? { "set-cookie": "sw_session=; Path=/; Max-Age=0" } : {}) }).end();
    },
    "POST /sentroweb-service/auth/private/authenticate": async (request, response) => {
      const sent = await readSent(request);
      events.push({ type: "authenticate" });
      if (sent.accountId !== FAKE_ACCOUNT_ID || sent.username !== FAKE_USERNAME || sent.password !== FAKE_PASSWORD) return json(response, { error: "bad credentials" }, 401);
      json(response, { otp: options.requireOtp }, 200, { "set-cookie": options.requireOtp ? "sw_pending=1; Path=/" : "sw_session=ok; Path=/; HttpOnly" });
    },
    "POST /sentroweb-service/auth/private/logout": (_, response) => {
      events.push({ type: "logout" });
      json(response, {}, 200, { "set-cookie": "sw_session=; Path=/; Max-Age=0" });
    },
    "POST /sentroweb-service/account/private/initializeApp": async (_, response) => {
      await sleepMs(options.initDelayMs);
      if (options.initStatus !== 200) return json(response, { error: "init failed" }, options.initStatus);
      json(response, { balance: options.balance });
    },
    "POST /sentroweb-service/account/private/checkquota": async (request, response) => {
      const name = String((await queryOf(request)).name);
      events.push({ type: "checkquota" });
      if (options.freeRepeats && searched.has(name)) {
        await sleepMs(options.repeatQuotaDelayMs);
        return json(response, { deductCredit: false, currentBalance: options.balance, uniqueNames: options.repeatQuotaUniqueNames });
      }
      const modalHtml = fixtureText("confirm-modal.html").replace("1 credit(s)", options.modalCost + " credit(s)");
      json(response, { deductCredit: true, currentBalance: options.balance, uniqueNames: [name], modalHtml });
    },
    "POST /sentroweb-service/screening/private/search": async (request, response) => {
      const query = await queryOf(request);
      const isEntity = query.searchEntity === true;
      const search: FakeSearch = {
        name: String(query.name),
        searchEntity: isEntity,
        searchIndividual: query.searchIndividual === true,
        fuzzy: query.fuzzy === true,
        country: String(query.country ?? ""),
        dateOfBirth: String(query.dateOfBirth ?? ""),
        gender: query.gender ?? null,
      };
      const isRepeat = searched.has(search.name);
      searched.add(search.name);
      searches.push(search);
      events.push({ type: "search", detail: search.name });
      if (isRepeat && options.failRepeatSearches) return json(response, { error: "boom" }, 500);
      await sleepMs(options.searchDelayMs);
      if (options.searchStatus !== 200) return json(response, { error: "boom" }, options.searchStatus);
      const [recorded] = JSON.parse(fixtureText("search-" + options.resolveCase(search.name, isEntity ? "ENTITY" : "INDIVIDUAL") + ".json"));
      const echo = (instead: string | null | undefined, sent: string) => (instead === undefined ? sent : (instead ?? ""));
      const { name, searchEntity, searchIndividual } = search;
      json(response, [
        { ...recorded, name, searchEntity, searchIndividual, fuzzyValue: options.echoFuzzy ?? search.fuzzy, country: echo(options.echoCountry, search.country), dateOfBirth: echo(options.echoDateOfBirth, search.dateOfBirth) },
      ]);
    },
    "GET /__result-html": (_, response, url) => {
      if (options.omitResultTitles) return html(response, '<div class="accordion ui"></div>');
      const isEntity = url.searchParams.get("entity") === "true";
      const page = fixtureText("result-" + options.resolveCase(url.searchParams.get("name") ?? "", isEntity ? "ENTITY" : "INDIVIDUAL") + ".html");
      // Like the real page: the heading for FATF is only there when a country was searched.
      html(response, url.searchParams.get("country") ? page : page.replace(/<div class="search-result-div"><div class="title search-title-div[^"]*"><i[^>]*><\/i>FATF[^<]*<\/div><\/div>/, ""));
    },
    "GET /__export-modal": (_, response) => html(response, fixtureText("export-modal.html")),
    "GET /sentroweb-service/report/private/download": async (_, response) => {
      events.push({ type: "download" });
      await sleepMs(options.pdfDelayMs);
      if (options.pdfStatus !== 200) return json(response, { error: "no report" }, options.pdfStatus);
      const pdf = "%PDF-1.4\n% fake report\n" + "x".repeat(2000) + "\n%%EOF\n";
      response.writeHead(200, { "content-type": "application/pdf", "content-disposition": `attachment; filename="${FAKE_PDF_FILENAME}"`, "content-length": pdf.length }).end(pdf);
    },
    "GET /__forbidden": (_, response, url) => {
      events.push({ type: "forbidden-click", detail: url.searchParams.get("what") ?? "" });
      json(response, {});
    },
    "GET /__event": (_, response, url) => {
      events.push({ type: url.searchParams.get("type") as FakeEvent["type"] });
      json(response, {});
    },
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://fake.local");
    const route = routes[request.method + " " + url.pathname];
    if (!route) return void response.writeHead(404).end("not found");
    if (url.pathname.startsWith("/sentroweb-service/") && !url.pathname.includes("/auth/") && !hasSession(request)) return json(response, {}, 401);
    try {
      await route(request, response, url);
    } catch {
      if (!response.headersSent) response.writeHead(500);
      response.end("fake server error");
    }
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));

  return {
    baseUrl: "http://127.0.0.1:" + (server.address() as AddressInfo).port,
    options,
    events,
    searches,
    count: (type) => events.filter((event) => event.type === type).length,
    close: () =>
      new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
