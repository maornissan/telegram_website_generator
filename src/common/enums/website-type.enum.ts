export enum WebsiteType {
  COMPANY = 'company',
  FREELANCER = 'freelancer',
  PORTFOLIO = 'portfolio',
  ECOMMERCE = 'ecommerce',
  BLOG = 'blog',
  LANDING = 'landing',
  RESTAURANT = 'restaurant',
  NONPROFIT = 'nonprofit',
  EVENT = 'event',
  PERSONAL = 'personal',
}

export const WEBSITE_TYPE_LABELS: Record<WebsiteType, string> = {
  [WebsiteType.COMPANY]: '🏢 Company',
  [WebsiteType.FREELANCER]: '💼 Freelancer',
  [WebsiteType.PORTFOLIO]: '🎨 Portfolio',
  [WebsiteType.ECOMMERCE]: '🛒 E-commerce',
  [WebsiteType.BLOG]: '✍️ Blog',
  [WebsiteType.LANDING]: '🚀 Landing page',
  [WebsiteType.RESTAURANT]: '🍽️ Restaurant',
  [WebsiteType.NONPROFIT]: '❤️ Non-profit',
  [WebsiteType.EVENT]: '🎟️ Event',
  [WebsiteType.PERSONAL]: '🙋 Personal',
};
