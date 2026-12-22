import { type ConsolaInstance, createConsola, LogLevels } from "consola";
import {
  type FetchError,
  type FetchOptions,
  ofetch,
  type ResponseType,
} from "ofetch";
import pc from "picocolors";
import { runtime } from "std-env";
import pkg from "../package.json" with { type: "json" };
import type {
  AssetQuery,
  ClientOptions,
  ErrorResponse,
  ListResponse,
  MapQuery,
  Result,
  RowReaderQuery,
  RowResponse,
  SearchQuery,
  SearchResponse,
  SheetQuery,
  SheetResponse,
  VersionQuery,
  VersionsResponse,
} from "./types";

export class Client {
  readonly #fetch: typeof ofetch;
  readonly #logger: ConsolaInstance;

  /**
   * Creates a client instance for [XIVAPI v2](https://v2.xivapi.com/).
   * @param {ClientOptions} [options] The options the client utilises.
   * @example ```ts
   * const xiv = new Client(); // use api defaults
   * const custom = new Client({ language: "jp" });
   *
   * type Item = { Name: string }; // optional typings
   *
   * const overrides = { query: { fields: "Name" } };
   * const { data } = await xiv.sheets.get<Item>("Item", 1, overrides);
   * console.log(data.fields.Name) // "Gil"
   * ```
   */
  public constructor(options: ClientOptions = {}) {
    options.dev ??= false;
    this.#logger = createConsola({
      defaults: {
        level:
          typeof options.dev === "boolean"
            ? options.dev
              ? LogLevels.verbose
              : LogLevels.info
            : options.dev,
        tag: pkg.name,
      },
    });

    this.#fetch = ofetch.create({
      method: "GET",
      baseURL: "https://v2.xivapi.com/api/",
      headers: {
        "User-Agent": `${pkg.name}/${pkg.version} (${runtime}; +${pkg.homepage})`,
      },
      query: { language: options.language, version: options.version },
      onRequest: async ({ options, request }) => {
        options.query ??= {};
        options.query = Object.fromEntries(
          Object.entries(options.query)
            .filter(([, value]) => value != null)
            .map(([k, v]) => [
              k,
              Array.isArray(v) ? v.join(k === "query" ? " " : ",") : String(v),
            ]),
        );

        const path = request.toString().replace(/^\//, "");
        const url = new URL(path, options.baseURL);
        this.#logger.verbose(
          `${pc.bgWhiteBright(` ${options.method} `)} ${pc.whiteBright(url.toString())}`,
        );
      },
      onResponse: ({ request, response }) => {
        const uri = new URL(request);
        this.#logger.verbose(
          `${(response.ok ? pc.bgGreen : pc.bgRed)(
            pc.black(` ${response.status} `),
          )} ${pc.whiteBright(uri.toString().split("?")[0])}${pc.dim(uri.search)}`,
        );
      },
      /* v8 ignore next -- @preserve */
      onRequestError: (ctx) => this.#logger.trace(ctx),
      onResponseError: (ctx) => this.#logger.trace(ctx),
    });
  }

  /* v8 ignore next -- @preserve */
  #decode(err: FetchError): ErrorResponse {
    const fallback: ErrorResponse = {
      code: err.status ?? 500,
      message: err.message,
    };

    if (err.data instanceof ArrayBuffer) {
      const text = new TextDecoder().decode(err.data);
      if (!text) return fallback;
      try {
        return JSON.parse(text) as ErrorResponse;
      } catch {
        return { ...fallback, message: text };
      }
    }

    if (typeof err.data === "string") {
      const text = err.data.trim();
      if (!text) return fallback;
      try {
        return JSON.parse(text) as ErrorResponse;
      } catch {
        return { ...fallback, message: text };
      }
    }

    if (err.data && typeof err.data === "object") {
      return err.data as ErrorResponse;
    }

    return fallback;
  }

  async #request<T, R extends ResponseType = "json">(
    path: string,
    options?: FetchOptions<R, T>,
  ): Promise<Result<T>> {
    return this.#fetch<T, R>(path, options)
      .then((data): Result<T> => ({ ok: true, data: data as T }))
      .catch(
        (err: FetchError): Result<T> => ({
          ok: false,
          error: this.#decode(err),
        }),
      );
  }

  /**
   * Endpoints for accessing game data on a file-by-file basis.
   * Commonly useful for fetching icons or other textures to display on the web.
   * @see https://v2.xivapi.com/api/docs#tag/assets
   */
  public readonly assets = {
    /**
     * Read an asset from the game at the specified path, converting it into a usable format.
     * If no valid conversion between the game file type and specified format exists, an error will be returned.
     * @see https://v2.xivapi.com/api/docs#tag/assets/GET/asset
     * @param {AssetQuery & VersionQuery} query Query parameters accepted by the asset endpoint.
     * @param {Omit<FetchOptions<"arrayBuffer", ArrayBuffer>, "query" | "params">} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
     * @returns {Promise<Result<ArrayBuffer>>} An asset byte stream. If the operation failed, an {@link ErrorResponse} will be provided.
     */
    get: async (
      query: AssetQuery & VersionQuery,
      overrides: Omit<
        FetchOptions<"arrayBuffer", ArrayBuffer>,
        "query" | "params"
      > = {},
    ): Promise<Result<ArrayBuffer>> => {
      return this.#request<ArrayBuffer, "arrayBuffer">("/asset", {
        ...overrides,
        query,
        responseType: "arrayBuffer",
      });
    },
    /**
     * Retrieve the specified map, composing it from split source files if necessary.
     * @see https://v2.xivapi.com/api/docs#tag/assets/GET/asset/map/{territory}/{index}
     * @param {string} territory Territory of the map to be retrieved. This typically takes the form of 4 characters, `[letter][number][letter][number]`.
     * @param {string} index Index of the map within the territory. This invariably takes the form of a two-digit zero-padded number.
     * @param {FetchOptions<"arrayBuffer", ArrayBuffer> & { query?: MapQuery & VersionQuery }} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
     * @returns {Promise<Result<ArrayBuffer>>} An asset byte stream. If the operation failed, an {@link ErrorResponse} will be provided.
     */
    map: async (
      territory: string,
      index: string | number,
      overrides: FetchOptions<"arrayBuffer", ArrayBuffer> & {
        query?: MapQuery & VersionQuery;
      } = {},
    ): Promise<Result<ArrayBuffer>> => {
      return this.#request<ArrayBuffer, "arrayBuffer">(
        `/asset/map/${territory}/${index}`,
        { ...overrides, responseType: "arrayBuffer" },
      );
    },
  };

  /**
   * Fetch information about rows and their related data that match the provided search query.
   * @see https://v2.xivapi.com/api/docs#tag/search/GET/search
   * @param {RowReaderQuery & SearchQuery & VersionQuery} query Query parameters accepted by the search endpoint.
   * @param {Omit<FetchOptions<"json", SearchResponse<F, T>>, "query" | "params">} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
   * @returns {Promise<Result<SearchResponse<F, T>>>} An array of rows in the provided query. If the operation failed, an {@link ErrorResponse} will be provided.
   */
  public async search<F = Record<string, unknown>, T = Record<string, unknown>>(
    query: RowReaderQuery & SearchQuery & VersionQuery,
    overrides?: Omit<
      FetchOptions<"json", SearchResponse<F, T>>,
      "query" | "params"
    >,
  ): Promise<Result<SearchResponse<F, T>>> {
    return this.#request<SearchResponse<F, T>, "json">("/search", {
      ...overrides,
      query,
    });
  }

  /**
   * Endpoints for reading data from the game's static relational data store.
   * @see https://v2.xivapi.com/api/docs#tag/sheets
   */
  public readonly sheets = {
    /**
     * List known excel sheets that can be read by the API.
     * @see https://v2.xivapi.com/api/docs#tag/sheets/GET/sheet
     * @param {FetchOptions<"json", ListResponse> & { query?: VersionQuery }} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
     * @returns {Promise<Result<ListResponse>>} An array of sheet names. If the operation failed, an {@link ErrorResponse} will be provided.
     */
    all: async (
      overrides?: FetchOptions<"json", ListResponse> & { query?: VersionQuery },
    ): Promise<Result<ListResponse>> => {
      return this.#request<ListResponse, "json">("/sheet", overrides);
    },
    /**
     * Read information about one or more rows and their related data.
     * @see https://v2.xivapi.com/api/docs#tag/sheets/GET/sheet/{sheet}
     * @param {string} sheet Name of the sheet to read.
     * @param {FetchOptions<"json", SheetResponse<F, T>> & { query?: RowReaderQuery & SheetQuery & VersionQuery }} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
     * @returns {Promise<Result<SheetResponse<F, T>>>} An array of rows in the provided sheet. If the operation failed, an {@link ErrorResponse} will be provided.
     */
    list: async <F = Record<string, unknown>, T = Record<string, unknown>>(
      sheet: string,
      overrides?: FetchOptions<"json", SheetResponse<F, T>> & {
        query?: RowReaderQuery & SheetQuery & VersionQuery;
      },
    ): Promise<Result<SheetResponse<F, T>>> => {
      return this.#request<SheetResponse<F, T>, "json">(
        `/sheet/${sheet}`,
        overrides,
      );
    },
    /**
     * Read detailed, filterable information from a single sheet row and its related data.
     * @see https://v2.xivapi.com/api/docs#tag/sheets/GET/sheet/{sheet}/{row}
     * @param {string} sheet Name of the sheet to read.
     * @param {string | number} row Row to read.
     * @param {FetchOptions<"json", RowResponse<F, T>> & { query?: RowReaderQuery & VersionQuery }} [overrides] Overrides and provides endpoint specific queries the client's `ofetch` {@link FetchOptions} defaults.
     * @returns {Promise<Result<RowResponse<F,T>>>} A row in the provided sheet. If the operation failed, an {@link ErrorResponse} will be provided.
     */
    get: async <F = Record<string, unknown>, T = Record<string, unknown>>(
      sheet: string,
      row: string | number,
      overrides?: FetchOptions<"json", RowResponse<F, T>> & {
        query?: RowReaderQuery & VersionQuery;
      },
    ): Promise<Result<RowResponse<F, T>>> => {
      return this.#request<RowResponse<F, T>, "json">(
        `/sheet/${sheet}/${row}`,
        overrides,
      );
    },
  };

  /**
   * List versions understood by the API.
   * @see https://v2.xivapi.com/api/docs#tag/versions/GET/version
   * @param {FetchOptions<"json", VersionsResponse>} [overrides] Overrides the client's `ofetch` {@link FetchOptions} defaults.
   * @returns {Promise<Result<VersionsResponse>>} An object containing supported game versions. If the operation failed, an {@link ErrorResponse} will be provided.
   */
  public async versions(
    overrides?: FetchOptions<"json", VersionsResponse>,
  ): Promise<Result<VersionsResponse>> {
    return this.#request<VersionsResponse>("/version", overrides);
  }
}
