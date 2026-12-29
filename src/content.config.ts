import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const cift = z.object({
  sorun: z.object({ baslik: z.string(), metin: z.string() }),
  karar: z.object({ baslik: z.string(), metin: z.string() }),
});

const metin = z.object({
  /** İlk ekrandaki tek cümle */
  cumle: z.string().max(60, 'Tek cümle en çok 60 karakter olabilir'),
  /** Proje sayfasının giriş cümlesi, arama ve paylaşım açıklaması */
  tanim: z.string().max(170),
  kararlar: z.array(cift).min(1),
  rol: z.string(),
  kanit: z.string(),
  sinir: z.string(),
});

const projeler = defineCollection({
  loader: glob({ pattern: '*/proje.yaml', base: './src/projeler', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      ad: z.string(),
      sira: z.number(),
      yil: z.number(),
      lisans: z.string(),
      yapi: z.string(),
      /** src/gorsel/akislar içindeki çizimlerden biri */
      akis: z.enum(['birlesme', 'donus', 'dalga', 'karar', 'paralel', 'durus', 'veri', 'sadelik']),
      /** İlk ekranda kayanın içinden çıkan parça: görsel ve yığındaki yeri (sol, üst, en; yüzde). Yoksa proje yalnızca listede durur. */
      dilim: z
        .object({
          gorsel: image(),
          yer: z.tuple([z.number(), z.number(), z.number()]),
          /** Taşın kendisi görselin neresinde başlar ve biter (0 üst, 1 alt); üstündeki nesne sayılmaz */
          tas: z.tuple([z.number(), z.number()]).default([0.05, 0.95]),
        })
        .optional(),
      /** Ana sayfada gösterilen kararın sırası (0'dan başlar) */
      one: z.number().int().min(0).default(0),
      deneme: z.enum(['tepsy', 'chalko', 'rimvo']).optional(),
      baglantilar: z.array(z.object({ adres: z.url(), tr: z.string(), en: z.string() })).min(1),
      /** 1280 × 640 paylaşım görseli */
      kapak: z.object({ tr: image(), en: image() }),
      ekranlar: z
        .array(z.object({ gorsel: image(), enGorsel: image().optional(), dar: z.boolean().default(false), tr: z.string(), en: z.string() }))
        .default([]),
      /** Ekranı olmayan projenin kendi çizimi (SVG) */
      cizim: z.object({ gorsel: image(), zemin: z.string(), tr: z.string(), en: z.string() }).optional(),
      tr: metin,
      en: metin,
    }),
});

export const collections = { projeler };
