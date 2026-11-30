export default {
    name: 'product',
    type: 'document',
    title: 'Product',
    fields: [
        {
            name: 'name',
            type: 'string',
            title: 'Name of Product'
        },
        {
            name: 'images',
            type: 'array',
            title: 'Product Images',
            of: [{type: 'image'}],
        },
        {
            name: 'description',
            type: 'text',
            title: 'Description of product',
        },
        {
            name: 'slug',
            type: 'slug',
            title: 'Product Slug',
            options: {
                source: 'name',
            },
        },
        {
            name: 'price',
            title: 'Price',
            type: 'number',
        },
        {
            name: 'price_id',
            title: 'Price ID',
            type: 'string'
        },
        {
            name: 'variants',
            title: 'Sizes & stock',
            type: 'array',
            description: 'Leave empty for one-size products with unlimited stock. Set stock to 0 to mark a size sold out.',
            of: [{
                type: 'object',
                name: 'variant',
                fields: [
                    { name: 'size', title: 'Size', type: 'string', validation: (rule: any) => rule.required() },
                    { name: 'stock', title: 'Units in stock', type: 'number', initialValue: 0, validation: (rule: any) => rule.required().min(0).integer() },
                ],
                preview: {
                    select: { title: 'size', subtitle: 'stock' },
                    prepare: ({ title, subtitle }: { title: string; subtitle: number }) => ({
                        title: title || 'Unnamed size',
                        subtitle: `${subtitle ?? 0} in stock`,
                    }),
                },
            }],
        },
        {
            name: 'category',
            title: 'Product Category',
            type: 'reference',
            to: [
                {
                    type: 'category',
                },
            ],
        },
    ],
}