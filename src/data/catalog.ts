// Allowed values come from the Prisma schema enums (type-only import: no runtime code).
export type { Category, VariantType } from "@/generated/prisma/enums";
import type { Category, VariantType } from "@/generated/prisma/enums";

export type Variant = {
  id: string;
  label: string;
  stock: number;
};

export type Product = {
  slug: string;
  caseNo: string;
  name: string;
  category: Category;
  price: number; // EUR
  description: string;
  image: string; // path under /photos
  variantType: VariantType;
  variants: Variant[];
  soldOut?: boolean;
};

function ringSizeVariants(stock: number): Variant[] {
  return ["5", "6", "7", "8", "9"].map((size) => ({
    id: size,
    label: `US ${size}`,
    stock,
  }));
}

function chainLengthVariants(stock: number): Variant[] {
  return ["16", "18", "20"].map((length) => ({
    id: length,
    label: `${length}"`,
    stock,
  }));
}

export const products: Product[] = [
  {
    slug: "meridian",
    caseNo: "01",
    name: "Meridian",
    category: "rings",
    price: 980,
    description:
      "A full circle of baguette-cut stones, set channel-tight. Light enters at every angle and stays.",
    image: "/photos/product-baguette-band.jpg",
    variantType: "ring_size",
    variants: ringSizeVariants(2),
  },
  {
    slug: "solstice",
    caseNo: "02",
    name: "Solstice",
    category: "rings",
    price: 1450,
    description:
      "A single stone held high on a knife-edge band. The longest light of the year, kept.",
    image: "/photos/product-ring-banana-leaf.jpg",
    variantType: "ring_size",
    variants: ringSizeVariants(2),
  },
  {
    slug: "nocturne",
    caseNo: "03",
    name: "Nocturne",
    category: "rings",
    price: 1120,
    description:
      "A dark cabochon in engraved gold. Worn like a secret.",
    image: "/photos/product-ring-dark-stone.jpg",
    variantType: "ring_size",
    variants: ringSizeVariants(0),
    soldOut: true,
  },
  {
    slug: "aster",
    caseNo: "04",
    name: "Aster",
    category: "rings",
    price: 760,
    description: "A slim solitaire, pavé shoulders. Small star, early evening.",
    image: "/photos/product-ring-leaf-v2.jpg",
    variantType: "ring_size",
    variants: ringSizeVariants(2),
  },
  {
    slug: "vow",
    caseNo: "05",
    name: "Vow",
    category: "rings",
    price: 1680,
    description: "A matched pair of hammered bands. Two circles, one line.",
    image: "/photos/hero-rings-on-leaf.jpg",
    variantType: "ring_size",
    variants: ringSizeVariants(2),
  },
  {
    slug: "hesper",
    caseNo: "06",
    name: "Hesper",
    category: "necklaces",
    price: 1890,
    description:
      "A gold fringe collar strung bead by bead. It moves half a breath behind you.",
    image: "/photos/product-fringe-necklace.jpg",
    variantType: "chain_length",
    variants: chainLengthVariants(3),
  },
  {
    slug: "umbra",
    caseNo: "07",
    name: "Umbra",
    category: "necklaces",
    price: 1240,
    description:
      "An octagonal amethyst behind a white-enamel frame. The colour of the hour after sunset.",
    image: "/photos/product-amethyst-pendant-v2.jpg",
    variantType: "chain_length",
    variants: chainLengthVariants(3),
  },
  {
    slug: "tide",
    caseNo: "08",
    name: "Tide",
    category: "necklaces",
    price: 890,
    description:
      "Strands of freshwater pearls, worn tangled or alone. Comes back with the evening.",
    image: "/photos/product-pearl-tangle.jpg",
    variantType: "chain_length",
    variants: chainLengthVariants(3),
  },
  {
    slug: "ember",
    caseNo: "09",
    name: "Ember",
    category: "earrings",
    price: 520,
    description:
      "Square drops in burnished gold. They hold the last warm light of the day.",
    image: "/photos/still-amber-evening.jpg",
    variantType: "default",
    variants: [{ id: "one-size", label: "One Size", stock: 4 }],
  },
  {
    slug: "lepida",
    caseNo: "10",
    name: "Lepida",
    category: "earrings",
    price: 640,
    description:
      "A gilded butterfly ear piece, worn climbing. Wings at rest.",
    image: "/photos/editorial-butterfly.jpg",
    variantType: "default",
    variants: [{ id: "one-size", label: "One Size", stock: 2 }],
  },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function byCategory(category: Category): Product[] {
  return products.filter((product) => product.category === category);
}
