export type Project = {
  id?: string;
  image?: string;
  imageAlt?: string;
  url: string;
  title: string;
  description: string;
  category: string;
  kind?: string;
  detail?: string;
  tags?: string[];
};

export type Social = {label:string;url:string};
