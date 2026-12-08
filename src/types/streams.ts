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
  _page?: number;
  /** 1 to 100; defaults to 25. */
  _count?: number;
  /**
   * `name` or `created`, optionally followed by `,0` (descending) or `,1` (ascending). Defaults to
   * `created,0`, newest first.
   */
  _order?: `${'name' | 'created'}${'' | ',0' | ',1'}`;
}

export interface Stream {
  Id: string;
  Created: string;
  Name: string;
  Network: string;
  Type: string;
  StreamTabId: string;
  CredentialId: string;
  Position: number;
}

/** The API lists the streams of the API user only. */
export interface StreamListParams {
  streamTabId?: string;
  _page?: number;
  /** 1 to 100; defaults to 25. */
  _count?: number;
  /**
   * `position` or `created`, optionally followed by `,0` (descending) or `,1` (ascending). Defaults
   * to `created,0`, newest first.
   */
  _order?: `${'position' | 'created'}${'' | ',0' | ',1'}`;
}

/**
 * The stream types the API accepts. Which ones a profile can use depends on its network: Twitter
 * takes `keyword`, `mention`, `feed`, `favorite` and `home`; LinkedIn `page`; Facebook `page` and
 * `tags`; Instagram `page` and `keyword`.
 */
export type StreamType = 'keyword' | 'mention' | 'feed' | 'favorite' | 'home' | 'page' | 'tags';

export type CreateStreamParams = {
  streamTabId: string;
  /** The social profile ID. The API takes the stream's network from this profile. */
  credential: string;
  position?: number;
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
  position: number;
}
