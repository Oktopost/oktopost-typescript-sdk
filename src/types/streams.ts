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

export interface StreamListParams {
  position?: number;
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
