import type { MetadataRoute } from "next";
import { CONFERENCES, VISA_GUIDES } from "@anchorpass/playbooks";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://huixing.zalize.com";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${base}/conferences`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/universities`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/wiki/policies`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/start`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];

  const conferenceRoutes: MetadataRoute.Sitemap = CONFERENCES.flatMap((c) => [
    { url: `${base}/c/${c.id}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${base}/c/${c.id}/visa`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${base}/c/${c.id}/trip`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${base}/c/${c.id}/plan`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
  ]);

  const visaRoutes: MetadataRoute.Sitemap = VISA_GUIDES.map((v) => ({
    url: `${base}/wiki/visa/${v.countryCode}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...conferenceRoutes, ...visaRoutes];
}
