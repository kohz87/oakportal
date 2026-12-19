import { describe, expect, it } from "vitest";
import { chooseEnabledConnector } from "./choose-enabled-connector";

// Made-up rows: only the id and the default flag matter to the rule.
const row = (id: string, isDefault = false) => ({ id, isDefault });

describe("chooseEnabledConnector", () => {
  it("gives nothing when there is no enabled connector", () => {
    expect(chooseEnabledConnector([])).toBeNull();
  });

  it("uses the only enabled connector even when it is not the default", () => {
    expect(chooseEnabledConnector([row("zz-one")])).toEqual(row("zz-one"));
  });

  it("gives nothing for two enabled connectors with none default", () => {
    expect(chooseEnabledConnector([row("zz-one"), row("zz-two")])).toBeNull();
  });

  it("uses the default when it is the second of two", () => {
    expect(chooseEnabledConnector([row("zz-one"), row("zz-two", true)])).toEqual(row("zz-two", true));
  });

  it("uses the one default among three", () => {
    expect(chooseEnabledConnector([row("zz-one"), row("zz-two", true), row("zz-three")])).toEqual(row("zz-two", true));
  });

  it("uses the default even when a plain connector is listed before it", () => {
    expect(chooseEnabledConnector([row("zz-plain"), row("zz-default", true)])).toEqual(row("zz-default", true));
  });
});
