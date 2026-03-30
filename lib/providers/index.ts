import { PinterestRapidApiProvider } from "./pinterest-rapidapi";
import { InstagramRapidApiProvider } from "./instagram-rapidapi";
import { InstagramYtDlpProvider } from "./instagram-ytdlp";
import type { MediaProvider } from "./types";

const instagramProvider: MediaProvider =
  process.env.INSTAGRAM_PROVIDER === "ytdlp"
    ? new InstagramYtDlpProvider()
    : new InstagramRapidApiProvider();

export const providers: Record<string, MediaProvider> = {
  pinterest: new PinterestRapidApiProvider(),
  instagram: instagramProvider,
};
