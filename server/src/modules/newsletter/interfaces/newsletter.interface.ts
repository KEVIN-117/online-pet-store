export interface NewsletterSubscriptionRecord {
  id: number;
  email: string;
  subscribedAt: Date;
}

export interface NewsletterSubscribeResponse {
  email: string;
  subscribedAt: string;
}
