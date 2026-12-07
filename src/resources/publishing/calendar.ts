import { BaseResource } from '../base-resource.js';
import { unwrap } from '../../http/unwrap.js';
import type { BaseHttpClient } from '../../http/base-client.js';
import type {
  BaseApiResponse,
  PaginatedApiResponse,
  SingleApiResponse,
} from '../../types/common.js';
import type {
  CalendarParams,
  CalendarResponse,
  CustomCalendarEvent,
  CustomCalendarEventListParams,
  CreateCustomCalendarEventParams,
  UpdateCustomCalendarEventParams,
} from '../../types/publishing.js';

export class CalendarCustomEventsResource extends BaseResource {
  /** `Items` is in the API's order: descending by `_order`, which defaults to `created`. */
  async list(
    params?: CustomCalendarEventListParams,
  ): Promise<PaginatedApiResponse<CustomCalendarEvent>> {
    // The API keys Items by event ID, in the query's order, and sends [] when no event matches.
    const response = await this.httpClient.get<
      BaseApiResponse & { Items: Record<string, CustomCalendarEvent> | []; Total: number }
    >('/calendar/custom-events', params);
    return { ...response, Items: Object.values(unwrap(response, 'Items')) };
  }

  async get(id: string): Promise<CustomCalendarEvent> {
    const response = await this.httpClient.get<
      SingleApiResponse<'Item', CustomCalendarEvent>
    >('/calendar/custom-events', { id });
    return unwrap(response, 'Item');
  }

  async create(
    params: CreateCustomCalendarEventParams,
  ): Promise<CustomCalendarEvent> {
    const response = await this.httpClient.post<
      SingleApiResponse<'Item', CustomCalendarEvent>
    >('/calendar/custom-events', params);
    return unwrap(response, 'Item');
  }

  async update(
    params: UpdateCustomCalendarEventParams,
  ): Promise<CustomCalendarEvent> {
    const { campaignIds, ...rest } = params;
    const payload =
      campaignIds === undefined
        ? rest
        : { ...rest, campaignIds: campaignIds.length ? campaignIds : '' };
    // This endpoint picks its action from the HTTP method, so an update must be a PUT. Its
    // controller parses the raw body (mergeRawBodyParams), and a description of up to 3000
    // characters is too long for a URL.
    const response = await this.httpClient.request<SingleApiResponse<'Item', CustomCalendarEvent>>(
      'PUT',
      '/calendar/custom-events',
      { body: payload },
    );
    return unwrap(response, 'Item');
  }

  async delete(id: string): Promise<BaseApiResponse> {
    return this.httpClient.delete<BaseApiResponse>('/calendar/custom-events', {
      id,
    });
  }
}

export class CalendarResource extends BaseResource {
  readonly customEvents: CalendarCustomEventsResource;

  constructor(httpClient: BaseHttpClient) {
    super(httpClient);
    this.customEvents = new CalendarCustomEventsResource(httpClient);
  }

  async get(params: CalendarParams): Promise<CalendarResponse> {
    const { filters, ...rest } = params;
    return this.httpClient.post<CalendarResponse>('/calendar', {
      ...rest,
      ...(filters ? { filters: JSON.stringify(filters) } : {}),
    });
  }
}
