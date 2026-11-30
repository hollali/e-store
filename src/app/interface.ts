export interface ProductVariant {
    size: string;
    stock: number;
}

export interface simplifiedProduct {
    _id: string;
    imageUrl: string;
    price: number;
    slug: string;
    categoryName:string;
    name: string;
    price_id?: string;
    rating?: number;
    reviewCount?: number;
    variants?: ProductVariant[];
}

export interface fullProduct {
    _id: string;
    images: any;
    price: number;
    slug: string;
    categoryName:string;
    name: string;
    description: string;
    price_id:string;
    variants?: ProductVariant[];
}

export interface Review {
    id: string;
    userId: string;
    userName: string;
    productId: string;
    rating: number;
  title: string | null;
  body: string | null;
  verified?: boolean | null;
  createdAt: string;
}
