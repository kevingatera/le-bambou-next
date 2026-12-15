import Image from "next/image";
import React from "react";
import { dynamicBlurDataUrl } from "~/app/_utils/ImageUtils";
import { withGalleryBaseUrl } from "~/app/_utils/galleryImages";
import { getGalleryVariantPath } from "~/app/_utils/galleryImageVariants";

export const CommunitySection = async () => {
  const culturalImage = withGalleryBaseUrl(
    getGalleryVariantPath(
      "/images/gallery/attractions/gorilla-guardians/cultural/gorillaguardiansvillage-culturalperformance-001.webp",
      "thumb",
    ) ?? "/images/gallery/attractions/gorilla-guardians/cultural/gorillaguardiansvillage-culturalperformance-001.webp",
  );
  const danceImage = withGalleryBaseUrl(
    getGalleryVariantPath(
      "/images/gallery/attractions/gorilla-guardians/cultural/gorillaguardiansvillage-culturalperformance-002.webp",
      "thumb",
    ) ?? "/images/gallery/attractions/gorilla-guardians/cultural/gorillaguardiansvillage-culturalperformance-002.webp",
  );
  const drummingImage = withGalleryBaseUrl(
    getGalleryVariantPath(
      "/images/gallery/attractions/gorilla-guardians/drumming/gorillaguardiansvillage-drumming-001.webp",
      "thumb",
    ) ?? "/images/gallery/attractions/gorilla-guardians/drumming/gorillaguardiansvillage-drumming-001.webp",
  );

  return (
    <section className="mx-auto max-w-[calc(100vw-2rem)] md:max-w-[calc(100vw-4rem)] py-12">
      <div className="px-0 sm:px-4 md:px-8 lg:px-16">
        <div className="">
          <h2 className="text-2xl md:text-3xl lg:text-4xl py-4">
            <strong id="Kinigi-journey" className="font-normal">
              Journey into Kinigi: A Tapestry of Adventure, Nature, and Culture
              in Rwanda&apos;s Enchanting Landscapes
            </strong>
          </h2>
          <div className="py-8 text-sm md:text-base lg:text-lg">
            Immerse yourself in the enchanting allure of Kinigi...
          </div>
          <div className="small-space"></div>
        </div>
        <div className="w-auto flex-initial">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            <div className="bg-[#b9c5c4] rounded-lg flex flex-col justify-start overflow-hidden">
              <div className="w-full h-48 md:h-auto md:aspect-video lg:aspect-auto lg:h-64 flex justify-center items-start overflow-hidden">
                <Image
                  src={culturalImage}
                  loading="lazy"
                  sizes="(max-width: 767px) 92vw, 88vw"
                  alt="Gorilla Guardians cultural performance"
                  width={2600}
                  height={1950}
                  unoptimized
                  className="community-image object-cover w-full h-full"
                  blurDataURL={await dynamicBlurDataUrl(
                    culturalImage,
                  )}
                  placeholder="blur"
                />
              </div>
              <div className="flex flex-col justify-center pt-6 pb-6 px-8 gap-[1.2em]">
                <h3 className="text-[#2c2c2c] mt-0 mb-0 font-sans text-[1.6em] font-normal">
                  <strong className="font-[Arial, Helvetica Neue, Helvetica, sans-serif] font-normal">
                    Gorilla Guardians Village<br />‍
                  </strong>
                </h3>
              </div>
            </div>
            <div className="bg-[#b9c5c4] rounded-lg flex flex-col justify-start overflow-hidden">
              <div className="w-full h-48 md:h-auto md:aspect-video lg:aspect-auto lg:h-64 flex justify-center items-start overflow-hidden">
                <Image
                  src={danceImage}
                  loading="lazy"
                  sizes="(max-width: 767px) 92vw, 88vw"
                  alt="Gorilla Guardians dance performance"
                  width={2600}
                  height={1950}
                  unoptimized
                  className="object-cover w-full h-full"
                  blurDataURL={await dynamicBlurDataUrl(
                    danceImage,
                  )}
                  placeholder="blur"
                />
              </div>
              <div className="flex flex-col justify-center pt-6 pb-6 px-8 gap-[1.2em]">
                <h3 className="text-[#2c2c2c] mt-0 mb-0 font-sans text-[1.6em] font-normal">
                  <strong className="font-[Arial, Helvetica Neue, Helvetica, sans-serif] font-normal">
                    Cultural Performances<br />‍
                  </strong>
                </h3>
              </div>
            </div>
            <div className="bg-[#b9c5c4] rounded-lg flex flex-col justify-start overflow-hidden">
              <div className="w-full h-48 md:h-auto md:aspect-video lg:aspect-auto lg:h-64 flex justify-center items-start overflow-hidden">
                <Image
                  src={drummingImage}
                  loading="lazy"
                  sizes="(max-width: 767px) 92vw, 88vw"
                  alt="Gorilla Guardians drumming performance"
                  width={1950}
                  height={2600}
                  unoptimized
                  className="object-cover object-[center_62%] w-full h-full"
                  blurDataURL={await dynamicBlurDataUrl(
                    drummingImage,
                  )}
                  placeholder="blur"
                />
              </div>
              <div className="flex flex-col justify-center pt-6 pb-[45px] px-8 gap-[1.2em]">
                <h3 className="text-[#2c2c2c] mt-0 mb-0 text-[1.6em] leading-[1.2]">
                  <strong className="font-[Arial, Helvetica Neue, Helvetica,  sans-serif] font-normal">
                    Traditional Drumming
                  </strong>
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
