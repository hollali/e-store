import {createClient} from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';

export const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'rhvfdi2z',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
    apiVersion: '2022-02-07',
    useCdn: true,
    perspective: 'published',
});

const builder = imageUrlBuilder(client)

export function urlFor(source : any){
    return builder.image(source);
}

export const writeClient = process.env.SANITY_WRITE_TOKEN
    ? client.withConfig({ token: process.env.SANITY_WRITE_TOKEN, useCdn: false })
    : null;