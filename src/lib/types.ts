export type Role = "admin" | "designer" | "viewer";

export type Profile = {
  id: string;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
};

export type Client = {
  id: string;
  name: string;
  code: string | null;
  color: string;
  sort_order: number;
  is_active: boolean;
};

export type Category = {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  is_active: boolean;
};

export type EffortLevel = {
  id: string;
  name: string;
  weight: number;
  sort_order: number;
};

export type EntryLink = { label: string; url: string };

/** Every entry is finished work by definition — the team only logs what's done,
 *  so there is no status field. */
export type Entry = {
  id: string;
  work_date: string;
  title: string;
  notes: string | null;
  links: EntryLink[];
  user_id: string;
  client_id: string;
  category_id: string;
  effort_id: string | null;
  user: Pick<Profile, "id" | "name" | "email"> | null;
  client: Pick<Client, "id" | "name" | "color"> | null;
  category: Pick<Category, "id" | "name" | "color"> | null;
  effort: Pick<EffortLevel, "id" | "name" | "weight"> | null;
};

export type Taxonomy = {
  clients: Client[];
  categories: Category[];
  efforts: EffortLevel[];
  team: Profile[];
};

export type Filters = {
  client?: string;
  designer?: string;
  category?: string;
};
