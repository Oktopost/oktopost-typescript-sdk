import { BaseResource } from '../base-resource.js';
import { sendEmptyList } from '../empty-values.js';
import { extendParams } from '../extend-params.js';
import { path, requireId } from '../../http/path.js';
import { unwrap, withoutResult } from '../../http/unwrap.js';
import { encodeJson, type BaseHttpClient, type CallOptions } from '../../http/base-client.js';
import type { Page } from '../../types/common.js';
import type {
  CalendarParams,
  CalendarResponse,
  CustomCalendarEvent,
  CustomCalendarEventCampaign,
  CustomCalendarEventListParams,
  CreateCustomCalendarEventParams,
  UpdateCustomCalendarEventParams,
} from '../../types/publishing.js';

const MAX_PAGE_SIZE = 100 as const;

type SentCampaign = Omit<CustomCalendarEventCampaign, 'Url' | 'Color'> &
  Partial<Pick<CustomCalendarEventCampaign, 'Url' | 'Color'>>;

type SentCustomEvent = Omit<CustomCalendarEvent, 'Description' | 'Campaigns'> & {
  Description?: string;
  Campaigns?: SentCampaign[];
};

// These endpoints drop every empty value from the answer, so an event without a description or
// campaigns, or a campaign without a URL, comes without the key. calendar.get() keeps them.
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
  ): Promise<Page<CustomCalendarEvent>> {
    // The API keys Items by event ID, in the query's order, and sends [] when no event matches.
    const response = await this.send<{
      Items: Record<string, SentCustomEvent> | [];
      Total: number;
    }>('GET', path`/calendar/custom-events`, { query: params }, options);
    return {
      ...withoutResult(response.body),
      Items: Object.values(unwrap(response, 'Items')).map(withEmptyFields),
      Total: unwrap(response, 'Total'),
    };
  }

  async *listAll(
    params?: Omit<CustomCalendarEventListParams, '_page' | '_count'>,
    options?: CallOptions,
  ): AsyncGenerator<CustomCalendarEvent, void, undefined> {
    yield* this.offsetPages((page) =>
      this.list(extendParams(params, { _page: page, _count: MAX_PAGE_SIZE }), options),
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
    id: string,
    params: UpdateCustomCalendarEventParams,
    options?: CallOptions,
  ): Promise<CustomCalendarEvent> {
    const eventId = requireId(id, 'send id of PUT /calendar/custom-events');
    // This endpoint picks its action from the HTTP method, so an update must be a PUT. It is the
    // one that reads a PUT body, and a description of up to 3000 bytes is too long for a URL.
    return withEmptyFields(
      await this.field<{ Item: SentCustomEvent }>(
        'PUT',
        path`/calendar/custom-events`,
        'Item',
        { body: extendParams(sendEmptyList(params, 'campaignIds'), { id: eventId }) },
        options,
      ),
    );
  }

  async delete(id: string, options?: CallOptions): Promise<void> {
    await this.send(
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

  /**
   * The calendar of a range of up to 60 days, in one answer: at most 10000 posts, the earliest
   * first. Posts shared from an advocacy board are left out.
   */
  async get(params: CalendarParams, options?: CallOptions): Promise<CalendarResponse> {
    const { filters } = params;
    const body = extendParams(params, {
      filters: filters ? encodeJson(filters, 'params.filters', 'POST /calendar') : undefined,
    });
    return this.fields<CalendarResponse>('POST', path`/calendar`, { body }, options);
  }
}
