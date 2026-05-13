import sharp from 'sharp'

export type PlatformFormat = 'instagram_feed' | 'reels_tiktok' | 'twitter'

const PLATFORM_SPECS: Record<PlatformFormat, { width: number; height: number }> = {
  instagram_feed: { width: 1080, height: 1080 },  // 1:1
  reels_tiktok:   { width: 1080, height: 1920 },  // 9:16
  twitter:        { width: 1600, height: 900  },  // 16:9
}

export async function transformForPlatform(
  imageBuffer: Buffer,
  platform: PlatformFormat
): Promise<Buffer> {
  const spec = PLATFORM_SPECS[platform]

  return sharp(imageBuffer)
    .resize(spec.width, spec.height, {
      fit: 'cover',
      position: 'attention',  // Smart crop: focuses on the face
    })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer()
}

export async function transformAllPlatforms(
  imageBuffer: Buffer
): Promise<Record<PlatformFormat, Buffer>> {
  const results = await Promise.all(
    (Object.keys(PLATFORM_SPECS) as PlatformFormat[]).map(async platform => ({
      platform,
      buffer: await transformForPlatform(imageBuffer, platform),
    }))
  )

  return Object.fromEntries(
    results.map(({ platform, buffer }) => [platform, buffer])
  ) as Record<PlatformFormat, Buffer>
}
