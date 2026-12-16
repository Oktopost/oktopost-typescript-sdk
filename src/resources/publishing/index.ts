import type { BaseHttpClient } from '../../http/base-client.js';
import { CampaignsResource } from './campaigns.js';
import { MessagesResource } from './messages.js';
import { PostsResource } from './posts.js';
import { PostLogResource } from './post-log.js';
import { CalendarResource } from './calendar.js';
import { TagsResource } from './tags.js';
import { LinksResource } from './links.js';

export class PublishingNamespace {
  readonly campaigns: CampaignsResource;
  readonly messages: MessagesResource;
  readonly posts: PostsResource;
  readonly postLog: PostLogResource;
  readonly calendar: CalendarResource;
  readonly tags: TagsResource;
  readonly links: LinksResource;

  constructor(httpClient: BaseHttpClient) {
    this.campaigns = new CampaignsResource(httpClient);
    this.messages = new MessagesResource(httpClient);
    this.posts = new PostsResource(httpClient);
    this.postLog = new PostLogResource(httpClient);
    this.calendar = new CalendarResource(httpClient);
    this.tags = new TagsResource(httpClient);
    this.links = new LinksResource(httpClient);
  }
}

export { CampaignsResource } from './campaigns.js';
export { MessagesResource } from './messages.js';
export { PostsResource } from './posts.js';
export { PostLogResource } from './post-log.js';
export { CalendarResource, CalendarCustomEventsResource } from './calendar.js';
export { TagsResource } from './tags.js';
export { LinksResource } from './links.js';
