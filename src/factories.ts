import { composition } from './composition/CompositionRoot';
import { KodikList } from './fluent/KodikList';
import { KodikSearch } from './fluent/KodikSearch';
import { KodikParser } from './KodikParser';

export async function createParser(token: string): Promise<KodikParser> {
    return new KodikParser(composition.credentials(token).token());
}

export async function createSearch(token: string): Promise<KodikSearch> {
    return new KodikSearch(composition.credentials(token).token());
}

export async function createList(token: string): Promise<KodikList> {
    return new KodikList(composition.credentials(token).token());
}
