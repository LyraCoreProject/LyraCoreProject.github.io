// The list this build was made from. The next build reads it when GitHub's API does not answer.
import source from "../../content/releases.json";

export const GET = () => Response.json(source);
