export enum Vibe {
  SERIOUS = 'Serious',
  SARCASTIC = 'Sarcastic',
  URGENT = 'Urgent',
  VIRAL = 'Viral',
  CINEMATIC = 'Cinematic',
  MINIMALIST = 'Minimalist',
  DRAMATIC = 'Dramatic',
  FUTURISTIC = 'Futuristic'
}

export enum ImageType {
  REALISTIC = 'Realistic Journalistic',
  THREE_D = '3D Rendered',
  EXPRESSIVE = 'Expressive Symbolic',
  CYBERPUNK = 'Cyberpunk',
  ABSTRACT = 'Abstract Art',
  ILLUSTRATION = 'Illustration',
  CINEMATIC_PHOTO = 'Cinematic Photography'
}

export enum TextPlacement {
  TOP = 'Top Center',
  CENTER = 'Middle Center',
  BOTTOM = 'Bottom Center',
  LEFT = 'Middle Left',
  RIGHT = 'Middle Right',
  NONE = 'None'
}

export enum LogoPlaceholder {
  TOP_RIGHT = 'Top Right',
  TOP_LEFT = 'Top Left',
  BOTTOM_RIGHT = 'Bottom Right',
  BOTTOM_LEFT = 'Bottom Left'
}

export enum AspectRatio {
  LANDSCAPE = '16:9',
  SQUARE = '1:1',
  PORTRAIT = '4:5',
  STORY = '9:16',
  WIDE = '21:9'
}

export interface ArticleAnalysis {
  headline: string;
  extraDetails: string;
  vibe: Vibe;
  imageType: ImageType;
  suggestedHooks: string[];
  recommendedHookWord?: string;
}

export interface GeneratedPrompt {
  subjectDescription: string;
  lightingDetails: string;
  emojiDetails: string;
  artisticBlendingDetails: string;
  compositionStrategy: string;
  colorTheory: string;
  cameraOptics: string;
  textureDetails: string;
  finalPrompt: string;
  dimensions: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  article: string;
  analysis: ArticleAnalysis;
  promptData: GeneratedPrompt;
  finalImage?: string;
}
