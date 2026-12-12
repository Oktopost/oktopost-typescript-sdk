export interface StreamTab {
  Id: string;
  Name: string;
  Status: string;
  Created: string;
}

export interface CreateStreamTabParams {
  name: string;
}

export interface UpdateStreamTabParams {
  name: string;
}

export interface StreamTabListParams {
  _page?: number | undefined;
  /** 1 to 100; defaults to 25. */
  _count?: number | undefined;
  /**
   * `name` or `created`, optionally followed by `,0` (descending, the default) or `,1`
   * (ascending). Defaults to `created,0`, newest first.
   */
  _order?: `${'name' | 'created'}${'' | ',0' | ',1'}` | undefined;
}

export interface Stream {
  Id: string;
  Created: string;
  Name: string;
  Network: string;
  /**
   * The network and the type, such as `tw.keyword`, `li.page`, `fb.page.tags` or `in.tag`, not the
   * `type` that `create()` takes.
   */
  Type: string;
  /** `null` when its tab was deleted. */
  StreamTabId: string | null;
  /** `null` when `updatePosition()` moves a stream whose profile the API user may no longer use. */
  CredentialId: string | null;
  Position: number;
}

/** The API lists the streams of the API user only. */
export interface StreamListParams {
  streamTabId?: string | undefined;
  _page?: number | undefined;
  /** 1 to 100; defaults to 25. */
  _count?: number | undefined;
  /**
   * `position` or `created`, optionally followed by `,0` (descending, the default) or `,1`
   * (ascending). Defaults to `created,0`, newest first.
   */
  _order?: `${'position' | 'created'}${'' | ',0' | ',1'}` | undefined;
}

/**
 * The stream types the API accepts. Which ones a profile can use depends on its network: Twitter
 * takes `keyword`, `mention`, `feed`, `favorite` and `home`; LinkedIn `page`, for a company page
 * only; Facebook `page` and `tags`, for a page only; Instagram `page` and `keyword`.
 */
export type StreamType = 'keyword' | 'mention' | 'feed' | 'favorite' | 'home' | 'page' | 'tags';

export type CreateStreamParams = {
  streamTabId: string;
  /** The social profile ID. The API takes the stream's network from this profile. */
  credential: string;
  /**
   * Defaults to `0`. The stream with the lowest position of its tab is first, and a position may be
   * negative. When another stream has this position, the streams from it on move one down.
   */
  position?: number | undefined;
} & (
  | { type: 'keyword'; keyword: string }
  | {
      type: 'feed';
      /** The X handle whose posts the stream shows. */
      user: string;
    }
  | { type: Exclude<StreamType, 'keyword' | 'feed'> }
);

export interface UpdateStreamPositionParams {
  /**
   * The stream with the lowest position of its tab is first, and a position may be negative. When
   * another stream has this position, the streams from it on move one down.
   */
  position: number;
}
