/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, Review } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Rose Gold Shahi Wedding Cake',
    price: 15500,
    description: 'A brilliant, multi-tier majestic cake finished in an elegant rose gold buttercream. Handcrafted sugar roses and delicate flecks of edible shahi gold leaf make this the absolute focal point of any Gojra wedding.',
    image: 'https://images.unsplash.com/photo-1527488220057-087ccdc1d054?w=600&auto=format&fit=crop&q=80',
    category: 'Wedding',
    rating: 5,
    flavors: ['Vanilla Salted Caramel', 'Choco-Fudge Luxe', 'Almond Pistachio'],
    weights: [4, 6, 8, 10]
  },
  {
    id: 'p2',
    name: 'Gojra Chocolate Truffle Dream',
    price: 2450,
    description: 'Our signature rich chocolate cake layered with premium dark chocolate ganache, decorated with gold-dusted chocolate truffles. A local bestseller for birthday celebrations.',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&auto=format&fit=crop&q=80',
    category: 'Chocolate',
    rating: 4.8,
    flavors: ['Classic Chocolate Fudge', 'Belgium Dark Truffle', 'Choco Mocha'],
    weights: [2, 3, 4]
  },
  {
    id: 'p3',
    name: 'Elegant Red Velvet Cream Cheese Luxe',
    price: 3200,
    description: 'Rich, moist layers of red velvet cake combined with frosting made from premium cream cheese. Highlighted with fresh red rose petals and rose gold glitter.',
    image: 'https://images.unsplash.com/photo-1586985289688-ca9cf4993ec0?w=600&auto=format&fit=crop&q=80',
    category: 'Classic',
    rating: 4.9,
    flavors: ['Red Velvet Deluxe', 'Strawberry Cream Cheese'],
    weights: [2, 3, 4]
  },
  {
    id: 'p4',
    name: 'KK Special Buttercream Magic',
    price: 1800,
    description: 'A soft, buttery, double-layer vanilla cake frosted with beautiful pastel pink buttercream swirls and gold chocolate pearls. Perfect for small family gatherings and celebrations.',
    image: 'https://images.unsplash.com/photo-1535141192574-5d4897c13636?w=600&auto=format&fit=crop&q=80',
    category: 'Classic',
    rating: 4.7,
    flavors: ['Vanilla Bean', 'Milky Butterscotch', 'Mango Delight'],
    weights: [1.5, 2, 3]
  },
  {
    id: 'p5',
    name: 'Strawberry Floral Buttercream Bento',
    price: 950,
    description: 'The cutest little lunchbox cake! Tender strawberry cake filled with fresh fruit compote and detailed with intricate, vintage-style buttercream embroidery. Extremely popular as a cute, personal gift.',
    image: 'https://images.unsplash.com/photo-1542826438-bd32f43d626f?w=600&auto=format&fit=crop&q=80',
    category: 'Bento',
    rating: 4.9,
    flavors: ['Fresh Strawberry Compote', 'Creamy Vanilla Rose'],
    weights: [0.75, 1]
  },
  {
    id: 'p6',
    name: 'Shahi Pistachio Almond Royal',
    price: 3800,
    description: 'A traditional twist on premium baking. Light sponge infused with real saffron (zafran), cardamoms, and layered with double-cream, topped with crushed Gojra dry-fruits and almonds.',
    image: 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=600&auto=format&fit=crop&q=80',
    category: 'Traditional',
    rating: 5,
    flavors: ['Royal Zafran Pistachio', 'Almond Kardamom Magic'],
    weights: [2, 3, 4]
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'r1',
    name: 'Khadija Fatima',
    rating: 5,
    comment: 'The Red Velvet cake from Cake Magic by KK was the highlight of our event in Gojra city! The design was extremely polished and the taste was heavenly. Delivered right on time!',
    date: '2026-05-15',
    approved: true
  },
  {
    id: 'r2',
    name: 'Zainab Bibi',
    rating: 5,
    comment: 'SubhanAllah! Beautiful custom rose gold colors. KK made our baby shower cake exactly like the picture we uploaded on the website. Extremely high level of detail!',
    date: '2026-05-20',
    approved: true
  },
  {
    id: 'r3',
    name: 'Muhammad Asif',
    rating: 5,
    comment: 'Highly recommended! Ordering online and sending the details on WhatsApp made customized ordering so easy. The Chocolate Truffle cake was very fresh and delicious!',
    date: '2026-05-24',
    approved: true
  }
];
