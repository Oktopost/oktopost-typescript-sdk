import { BaseResource } from '../base-resource.js';
import { path, requireId } from '../../http/path.js';
import { unwrap } from '../../http/unwrap.js';
import { encodeJson, type BaseHttpClient, type CallOptions } from '../../http/base-client.js';
import type { BaseApiResponse, PaginatedApiResponse } from '../../types/common.js';
import type {
  CalendarParams,
  CalendarResponse,
  CustomCalendarEvent,
  CustomCalendarEventCampaign,
  CustomCalendarEventListParams,
  CreateCustomCalendarEventParams,
  UpdateCustomCalendarEventParams,
} from '../../types/publishing.js';

const MAX_PAGE_SIZE = 100;

type SentCampaign = Omit<CustomCalendarEventCampaign, 'Url' | 'Color'> &
  Partial<Pick<CustomCalendarEventCampaign, 'Url' | 'Color'>>;

type SentCustomEvent = Omit<CustomCalendarEvent, 'Description' | 'Campaigns'> & {
  Description?: string;
  Campaigns?: SentCampaign[];
};

// These endpoints answer with Narrow::toArray($event), which drops every empty value, so an event
// without a description or campaigns, or a campaign without a URL, comes without the key.
// calendar.get() keeps them (Narrow::toArray($event, true)).
function withEmptyFields(event: SentCustomEvent): CustomCalendarEvent {
  return {
    ...event,
    Description: event.Description ?? '',
    Campaigns: (event.Campaigns ?? []).map((campaign) => ({
      ...campaign,
      Url: campaign.Url ?? '',
      Color: campaign.Color ?? '',
    })),
  };
}

export class CalendarCustomEventsResource extends BaseResource {
  /** `Items` is in the API's order: descending by `_order`, which defaults to `created`. */
  async list(
    params?: CustomCalendarEventListParams,
    options?: CallOptions,
  ): Promise<PaginatedApiResponse<CustomCalendarEvent>> {
    // The API keys Items by event ID, in the query's order, and sends [] when no event matches.
    const response = await this.send<
      BaseApiResponse & { Items: Record<string, SentCustomEvent> | []; Total: number }
    >('GET', path`/calendar/custom-events`, { query: params }, options);
    return {
      ...response.body,
      Items: Object.values(unwrap(response, 'Items')).map(withEmptyFields),
    };
  }

  async *listAll(
    params?: Omit<CustomCalendarEventListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CustomCalendarEvent, void, undefined> {
    yield* this.offsetPages((page) =>
      this.list({ ...params, _page: page, _count: MAX_PAGE_SIZE }, options),
    );
  }

  async get(id: string, options?: CallOptions): Promise<CustomCalendarEvent> {
    return withEmptyFields(
      await this.field<{ Item: SentCustomEvent }>(
        'GET',
        path`/calendar/custom-events`,
        'Item',
        { query: { id: requireId(id, 'send id of GET /calendar/custom-events') } },
        options,
      ),
    );
  }

  async create(
    params: CreateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent> {
    return withEmptyFields(
      await this.field<{ Item: SentCustomEvent }>(
        'POST',
        path`/calendar/custom-events`,
        'Item',
        { body: params },
        options,
      ),
    );
  }

  async update(
    params: UpdateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent> {
    const { campaignIds, ...rest } = params;
    const payload =
      campaignIds === undefined
        ? rest
        : { ...rest, campaignIds: campaignIds.length ? campaignIds : '' };
    // This endpoint picks its action from the HTTP method, so an update must be a PUT. Its
    // controller parses the raw body (mergeRawBodyParams), and a description of up to 3000
    // characters is too long for a URL.
    return withEmptyFields(
      await this.field<{ Item: SentCustomEvent }>(
        'PUT',
        path`/calendar/custom-events`,
        'Item',
        { body: payload },
        options,
      ),
    );
  }

  async delete(id: string, options?: CallOptions): Promise<BaseApiResponse> {
    return this.body<BaseApiResponse>(
      'DELETE',
      path`/calendar/custom-events`,
      { query: { id: requireId(id, 'send id of DELETE /calendar/custom-events') } },
      options,
    );
  }
}

export class CalendarResource extends BaseResource {
  readonly customEvents: CalendarCustomEventsResource;

  constructor(httpClient: BaseHttpClient) {
    super(httpClient);
    this.customEvents = new CalendarCustomEventsResource(httpClient);
  }

  async get(params: CalendarParams, options?: CallOptions): Promise<CalendarResponse> {
    const { filters, ...rest } = params;
    const body = filters
      ? { ...rest, filters: encodeJson(filters, 'params.filters', 'POST /calendar') }
      : rest;
    return this.body<CalendarResponse>('POST', path`/calendar`, { body }, options);
  }
}
