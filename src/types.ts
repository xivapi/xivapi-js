import type { LogLevel } from "consola";

declare module "ofetch" {
  interface FetchOptions {
    dev?: boolean | LogLevel;
  }
}

export type AssetQuery = {
  /** Format that the asset should be converted into. */
  format: SchemaFormat;
  /** Game path of the asset to retrieve. */
  path: `${string}.tex`;
};

export type ClientOptions = {
  /** Language to use for data sheets. */
  language?: SchemaLanguage;
  /** Enables dev mode, useful for debugging. @default false */
  dev?: boolean | LogLevel;
  /** Game version to utilise in queries. @example "latest" */
  version?: GameVersion;
};

/** General purpose error response structure. */
export type ErrorResponse = {
  /** HTTP status code of the error. Will match the server response code. */
  code: number;
  /** Description of what went wrong. */
  message: string;
};

export type GameVersion = "latest" | `${number}.${number}${"" | `x${number}`}`;

/** Response structure for the list endpoint. */
export type ListResponse = {
  /** Array of {@link SheetMetadata} known to the API. */
  sheets: SheetMetadata[];
};

export type MapQuery = {
  /** Format that the asset should be converted into. */
  format: SchemaFormat;
};

export type Result<T, E = ErrorResponse> =
  | { ok: true; data: Readonly<T>; error?: never }
  | { ok: false; data?: never; error: Readonly<E> };

/** Query parameters accepted by endpoints that retrieve excel row data. */
export type RowReaderQuery = {
  /** Data fields to read for selected rows. */
  fields?: string | string[];
  /** Language to use for data with no language otherwise specified in the fields filter. */
  language?: SchemaLanguage;
  /** Schema that row data should be read with. */
  schema?: string; // ^.+(@.+)?$
  /** Data fields to read for selected rows' transient row, if any is present. */
  transient?: string | string[];
};

export type RowResponse<
  F = Record<string, unknown>,
  T = Record<string, unknown>,
> = {
  /** Field values for this row, according to the current schema and field filter. */
  fields: F;
  /** ID of this row. */
  row_id: number;
  /** The canonical specifier for the schema used in this response. */
  schema: string;
  /** The canonical specifier for the version used in this response. */
  version: string;
  /** Subrow ID of this row, when relevant. */
  subrow_id?: number;
  /** Field values for this row's transient row, if any is present, according to the current schema and transient filter. */
  transient?: T;
};

export type RowResult<
  F = Record<string, unknown>,
  T = Record<string, unknown>,
> = {
  /** Field values for this row, according to the current schema and field filter. */
  fields: F;
  /** ID of this row. */
  row_id: number;
  /** Subrow ID of this row, when relevant. */
  subrow_id?: number;
  /** Field values for this row's transient row, if any is present, according to the current schema and transient filter. */
  transient?: T;
};

/** Format that the asset should be converted into. */
export type SchemaFormat = "jpg" | "png" | "webp";

/**
 * Known languages supported by the game data format.
 * Not all languages that are supported by the format are valid for all editions of the game. For example, the global game client acknowledges the existence of `chs` and `kr`, however does not provide any data for them.
 */
export type SchemaLanguage =
  "none" | "ja" | "en" | "de" | "fr" | "chs" | "cht" | "kr";

/** Query paramters accepted by the search endpoint. */
export type SearchQuery = RowReaderQuery &
  VersionQuery &
  (
    | {
        cursor?: never;
        /** Search query to execute in this request. Must be specified if not querying a cursor. URL special characters, such as `+`, must be escaped to prevent mis-parses of the query. */
        query: string | string[];
        /** List of excel sheets that the query should be run against. At least one must be specified if not querying a cursor. */
        sheets: string | string[];
      }
    | {
        /** Continuation token to retrieve further results from a prior search request. If specified, takes priority over `query`. */
        cursor: string;
        query?: never;
        sheets?: never;
      }
  ) & {
    /** Maximum number of rows to return. To paginate, provide the cursor token provided in `next` to the `cursor` parameter. */
    limit?: number;
  };

/** Result found by a search query, hydrated with data from the underlying excel row the result represents. */
export type SearchResult<
  F = Record<string, unknown>,
  T = Record<string, unknown>,
> = {
  /** Field values for this row, according to the current schema and field filter. */
  fields: F;
  /** ID of this row. */
  row_id: number;
  /** Relevance score for this entry. These values only loosely represent the relevance of an entry to the search query. No guarantee is given that the discrete values, nor resulting sort order, will remain stable. */
  score: number;
  /** Excel sheet this result was found in. */
  sheet: string;
  /** Subrow ID of this row, when relevant. */
  subrow_id?: number;
  /** Field values for this row's transient row, if any is present, according to the current schema and transient filter. */
  transient?: T;
};

/** Response structure for the search endpoint. */
export type SearchResponse<
  F = Record<string, unknown>,
  T = Record<string, unknown>,
> = {
  /** Array of {@link SearchResult} found by the query, sorted by their relevance. */
  results: SearchResult<F, T>[];
  /** The canonical specifier for the schema used in this response. */
  schema: string;
  /** The canonical specifier for the version used in this response. */
  version: string;
  /** A cursor that can be used to retrieve further results if available. */
  next?: string;
};

/** Metadata about a single sheet. */
export type SheetMetadata = {
  /** The name of the sheet. */
  name: string;
};

/** Query parameters accepted by the sheet endpoint. */
export type SheetQuery = (
  | {
      /** Fetch rows after the specified row. Behavior is undefined if both `rows` and `after` are provided. */
      after?: string; // ^\d+(:\d+)?$
      rows?: never;
    }
  | {
      after?: never;
      /** Rows to fetch from the sheet, as a comma-separated list. Behavior is undefined if both `rows` and `after` are provided. */
      rows?: string | string[];
    }
) & {
  /** Maximum number of rows to return. To paginate, provide the last returned row to the next request's `after` parameter. */
  limit?: number;
};

/** Response structure for the sheet endpoint. */
export type SheetResponse<
  F = Record<string, unknown>,
  T = Record<string, unknown>,
> = {
  /** Array of {@link RowResult} retrieved by the query. */
  rows?: RowResult<F, T>[];
  /** The canonical specifier for the schema used in this response. */
  schema: string;
  /** The canonical specifier for the version used in this response. */
  version: string;
};

/** Metadata about a single version supported by the API. */
export type VersionMetadata = {
  /** Canonical key for this version. */
  key: string;
  /** Names associated with this version. Version names specified here are accepted by the `version` query parameter throughout the API. */
  names: GameVersion[];
};

/** Query parameters accepted by endpoints that interact with versioned game data. */
export type VersionQuery = {
  /** Game version to utilise for this query. */
  version?: GameVersion;
};

/** Response structure for the version endpoint. */
export type VersionsResponse = {
  /** Array of {@link VersionMetadata} available in the API. */
  versions: VersionMetadata[];
};
