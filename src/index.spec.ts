import consola, { LogLevels } from "consola";
import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest";
import { Client } from ".";
import type {
  ErrorResponse,
  ListResponse,
  RowResponse,
  SearchResponse,
  SheetResponse,
  VersionsResponse,
} from "./types";

describe("@xivapi/js", () => {
  beforeAll(() => consola.wrapAll());
  beforeEach(() => consola.mockTypes(() => vi.fn()));

  describe("init", () => {
    it("can initialise a client", () => {
      const xiv = new Client();

      expectTypeOf(xiv).toExtend<Client>();
      expectTypeOf(xiv.assets).toBeObject();
      expectTypeOf(xiv.search).toBeFunction();
      expectTypeOf(xiv.sheets).toBeObject();
      expectTypeOf(xiv.versions).toBeFunction();
    });

    it("can initialise a custom client", async () => {
      const xiv = new Client({ language: "ja", dev: true, version: "7.0" });
      expect(() => new Client({ dev: LogLevels.debug })).not.toThrow();

      expectTypeOf(xiv).toExtend<Client>();
      await xiv.sheets.get("Item", 1);
    });
  });

  const xiv = new Client();

  type Item = { Name: string };

  describe("assets", () => {
    describe("get", () => {
      it("returns a valid game asset", async () => {
        const result = await xiv.assets.get({
          path: "ui/icon/051000/051474_hr1.tex",
          format: "png",
        });

        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.data).toBeInstanceOf(ArrayBuffer);
          expectTypeOf(result.data).toEqualTypeOf<Readonly<ArrayBuffer>>();
        }
      });

      it("returns an error if an invalid path was provided", async () => {
        const result = await xiv.assets.get({
          path: "invalid/path/to.tex",
          format: "png",
        });

        expect(result.ok).toBe(false);
        if (!result.ok) {
          expectTypeOf(result.error).toExtend<ErrorResponse>();
          expect(result.error).toMatchObject({
            code: expect.any(Number),
            message: expect.any(String),
          });
        }
      });
    });

    describe("map", () => {
      it("returns a valid composed map", async () => {
        const result = await xiv.assets.map("s1d1", "00");

        expect(result.ok).toBe(true);
        if (result.ok) {
          expect(result.data).toBeInstanceOf(ArrayBuffer);
          expectTypeOf(result.data).toEqualTypeOf<Readonly<ArrayBuffer>>();
        }
      });

      it("returns an error if an invalid path was provided", async () => {
        const result = await xiv.assets.map("invalid", "00");

        expect(result.ok).toBe(false);
        if (!result.ok) {
          expectTypeOf(result.error).toExtend<ErrorResponse>();
          expect(result.error).toMatchObject({
            code: expect.any(Number),
            message: expect.any(String),
          });
        }
      });
    });
  });

  describe("search", () => {
    it("can handle a claused query", async () => {
      const result = await xiv.search<Item>({
        sheets: "Action",
        query: 'Name="Rainbow Drip"',
        fields: "Name",
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expectTypeOf(result.data).toEqualTypeOf<
          Readonly<SearchResponse<Item>>
        >();
        expect(result.data.results[0].fields.Name).toStrictEqual(
          "Rainbow Drip",
        );
      }
    });

    it("can handle muliple clause queries", async () => {
      type Specifier = Item & { ClassJobLevel: number };
      const result = await xiv.search<Specifier>({
        sheets: "Action",
        query: ["ClassJobLevel=92", 'Name="Rainbow Drip"'],
        fields: ["ClassJobLevel", "Name"],
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expectTypeOf(result.data).toEqualTypeOf<
          Readonly<SearchResponse<Specifier>>
        >();
      }
    });

    it("can handle muliple sheets", async () => {
      const result = await xiv.search<Item>({
        sheets: ["Action", "Item"],
        query: 'Name~"rainbow"',
        fields: "Name",
      });

      expect(result.ok).toBe(true);
      if (result.ok) {
        expectTypeOf(result.data).toEqualTypeOf<
          Readonly<SearchResponse<Item>>
        >();
      }
    });

    it("returns an error if missing queries", async () => {
      // @ts-expect-error
      const result = await xiv.search({});

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expectTypeOf(result.error).toExtend<ErrorResponse>();
        expect(result.error).toMatchObject({
          code: expect.any(Number),
          message: expect.any(String),
        });
      }
    });
  });

  describe("sheets", () => {
    describe("all", () => {
      it("returns known excel sheets", async () => {
        const result = await xiv.sheets.all();

        expect(result.ok).toBe(true);
        if (result.ok)
          expectTypeOf(result.data).toEqualTypeOf<Readonly<ListResponse>>();
      });
    });

    describe("list", () => {
      it("returns rows from provided sheet", async () => {
        const result = await xiv.sheets.list<Item>("Item", {
          query: { fields: "Name" },
        });

        expect(result.ok).toBe(true);
        if (result.ok) {
          expectTypeOf(result.data).toEqualTypeOf<
            Readonly<SheetResponse<Item>>
          >();
        }
      });

      it("returns an error if an invalid sheet was provided", async () => {
        const result = await xiv.sheets.list("invalid");

        expect(result.ok).toBe(false);
        if (!result.ok) {
          expectTypeOf(result.error).toExtend<ErrorResponse>();
          expect(result.error).toMatchObject({
            code: expect.any(Number),
            message: expect.any(String),
          });
        }
      });
    });

    describe("get", () => {
      type Item = { Name: string };
      it("returns rows from provided sheet", async () => {
        const result = await xiv.sheets.get<Item>("Item", 1, {
          query: { fields: "Name" },
        });

        expect(result.ok).toBe(true);
        if (result.ok) {
          expectTypeOf(result.data).toEqualTypeOf<
            Readonly<RowResponse<Item>>
          >();
          expect(result.data.fields.Name).toStrictEqual("Gil");
        }
      });

      it("returns an error if an invalid sheet was provided", async () => {
        const result = await xiv.sheets.get("invalid", 0);

        expect(result.ok).toBe(false);
        if (!result.ok) {
          expectTypeOf(result.error).toExtend<ErrorResponse>();
          expect(result.error).toMatchObject({
            code: expect.any(Number),
            message: expect.any(String),
          });
        }
      });
    });
  });

  describe("versions", () => {
    it("returns supported game versions", async () => {
      const result = await xiv.versions();

      expect(result.ok).toBe(true);
      if (result.ok) {
        expectTypeOf(result.data).toEqualTypeOf<Readonly<VersionsResponse>>();
      }
    });
  });
});
