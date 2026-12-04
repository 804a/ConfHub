import { conferences } from './conferences';
import { speakers } from './speakers';
import { talks } from './talks';

export async function fetchCatalog(simulateError: boolean) {
  await new Promise(resolve => setTimeout(resolve, 420));
  if (simulateError) throw new Error('Mock catalog error');
  return { conferences, speakers, talks };
}

export type Catalog = Awaited<ReturnType<typeof fetchCatalog>>;
