import { wordSample } from "./word-sample";

const ARIAL = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
const TEN = '<w:sz w:val="20"/>';

// A made-up directors' resolution in Word as Oakcloud writes them: Arial 10, a line under its title, space between its paragraphs, a place for numbered resolutions, and one date
// printed in three parts ("Dated this 9 day of July, 2026") on the page to sign.
export async function resolutionWordFile(): Promise<Uint8Array> {
  const W = wordSample();
  const words = (text: string, more = "") => W.run(text, ARIAL + more + TEN);
  const field = (tag: string, title: string, more = "", extra = "<w:text/>") => W.field(tag, title, ARIAL + more + TEN, extra);
  const part = (title: string, pattern: string) => field("resolution.date", title, "", '<w:date><w:dateFormat w:val="' + pattern + '"/><w:lid w:val="en-SG"/></w:date>');
  const place = ({ after = 200, align = "", more = "" }: { after?: number; align?: string; more?: string }) =>
    more + '<w:spacing w:before="0" w:after="' + after + '" w:line="240" w:lineRule="auto"/>' + (align ? '<w:jc w:val="' + align + '"/>' : "") + "<w:rPr>" + ARIAL + TEN + "</w:rPr>";
  const body = [
    W.p(field("company.name", "Company Name", "<w:b/><w:caps/>"), place({ after: 0, align: "center" })),
    W.p(words("(Registration Number ") + field("company.uen", "Company UEN") + words(")"), place({ after: 0, align: "center" })),
    W.p(words("(“Company”)", "<w:b/>"), place({ after: 360, align: "center" })),
    W.p(words("DIRECTORS’ RESOLUTIONS IN WRITING", "<w:b/>"), place({ after: 240, more: '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="000000"/></w:pBdr>' })),
    W.p(words("We, the undersigned, being all the directors of the Company, hereby consent to the following resolutions:"), place({ align: "both" })),
    W.p(words("RESOLVED THAT: -", "<w:b/>"), place({})),
    W.control("resolution.items", W.p(words("[Numbered resolutions]"), place({ align: "both" }))),
    W.p("", place({})),
    W.p(words("[Signature Page Follow]", "<w:i/>"), place({ align: "center" })),
    W.p(words("Dated this ") + part("Resolution Day", "d") + words(" day of ") + part("Resolution Month", "MMMM") + words(", ") + part("Resolution Year", "yyyy"), place({ after: 480, align: "center", more: "<w:pageBreakBefore/>" })),
    W.repeat("repeat.directors", W.p("", place({ after: 600 })) + W.p(words("___________________________"), place({ after: 0 })) + W.p(field("director.name", "Director Name", "<w:caps/>"), place({ after: 0 })) + W.p(field("director.role", "Director Role"), place({ after: 240 }))),
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>',
  ].join("");
  const styles = '<w:styles NS><w:docDefaults><w:rPrDefault><w:rPr>' + ARIAL + TEN + '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="200" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  return W.file(body, {}, { "word/styles.xml": styles });
}
