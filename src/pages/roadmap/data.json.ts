// The milestones this build was made from. The next build reads them when GitHub's API does not answer.
import source from "../../content/milestones.json";

export const GET = () => Response.json(source);
