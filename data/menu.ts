import data from "./menu.json";

// All menu content lives here (data/menu.json is shared with the Worker and the rules tests). Prices and details come from the shop's original site.

export type Category = "savory" | "sweet" | "drink";

export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: Category;
  details: string[];
};

export const categories: { id: Category | "all"; label: string }[] = [
  { id: "all", label: "ทั้งหมด" },
  { id: "savory", label: "แซนวิช & เบอร์เกอร์" },
  { id: "sweet", label: "ขนมปังหวาน" },
  { id: "drink", label: "เครื่องดื่ม" },
];

export const menu: MenuItem[] = data as MenuItem[];

export const imageOf = (item: MenuItem) => `/images/menu/${item.id}.webp`;

/** Portrait 3:4 version, used for the framed prints in the 3D hall. */
export const posterOf = (item: MenuItem) => `/images/menu/${item.id}-p.webp`;

export const categoryLabel: Record<Category, string> = {
  savory: "แซนวิช & เบอร์เกอร์",
  sweet: "ขนมปังหวาน",
  drink: "เครื่องดื่ม",
};

export const categoryTag: Record<Category, string> = {
  savory: "SANDWICH",
  sweet: "SWEET BREAD",
  drink: "DRINK",
};
