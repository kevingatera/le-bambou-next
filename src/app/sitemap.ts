import type { MetadataRoute } from 'next'

const BASE_URL = 'https://lebambougorillalodge.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    '',
    '/about',
    '/contact',
    '/stay',
    '/family-cottage',
    '/explore',
    '/hotel-policies',
    '/gorilla-visitation-guidelines',
    '/trade-partners',
    '/booking',
  ]

  return routes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : route.startsWith('/stay') ? 0.9 : 0.8,
  }))
}
