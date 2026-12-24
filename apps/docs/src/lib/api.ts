/** The generated API tables (scripts/generate-api.ts), typed with the generator's own types. */
import type { Api } from '../../scripts/generate-api';
import json from '../generated/api.json';

export type { Api, ApiMember } from '../../scripts/generate-api';

export const api: Api = json;
