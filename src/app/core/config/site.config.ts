import { SiteConfig } from '../models/site-config';

/** Empty fields are intentional: do not invent commercial information or URLs. */
export const siteConfig = {
  brand: {
    name: '3D Flash',
    description: 'Impressão 3D',
    concept: 'Da imaginação à realidade',
  },
  links: {
    instagram: 'https://www.instagram.com/3dflash.oficial?knvt=dnp6dmttbzAyNGg4',
    whatsapp: 'https://chat.whatsapp.com/BRPhB5uuFO8KFx5Y0eL3m0?s=cl&p=i&iam=2',
    hotmart: 'https://pay.kiwify.com.br/aqztUSJ',
    personalizedEnrollment: 'https://pay.kiwify.com.br/PmrcGlx',
    stlLibrary: 'https://makerworld.com/en/@gustavonatan?appSharePlatform=copy',
    productCatalog: 'https://collshp.com/3dflash.oficial?view=storefront',
    course: '/curso',
  },
  course: { name: '', duration: '', introduction: '' },
} as const satisfies SiteConfig;
