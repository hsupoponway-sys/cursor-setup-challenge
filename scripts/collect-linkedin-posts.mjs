import fs from "node:fs/promises";
import path from "node:path";

const ACTOR_ID = "harvestapi~linkedin-post-search";
const OUTPUT_ROOT = path.join("research", "linkedin-posts");
const POSTS_PER_PROFILE = 15;

const profiles = [
  "https://www.linkedin.com/in/retentionadam/",
  "https://www.linkedin.com/in/emircatli/",
  "https://www.linkedin.com/in/laraacostar/",
  "https://www.linkedin.com/in/guillaume-moubeche-a026541b2/",
  "https://www.linkedin.com/in/josh-braun/",
  "https://www.linkedin.com/in/rosannacampbell/",
  "https://www.linkedin.com/in/davegerhardt/",
  "https://www.linkedin.com/in/amandanat/",
  "https://www.linkedin.com/in/austin-t-hughes/",
  "https://www.linkedin.com/in/max-greenwald/",
];

function slugFromLinkedInUrl(profileUrl) {
  const url = new URL(profileUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  return parts.at(-1).replace(/[^a-z0-9-]/gi, "-").toLowerCase();
}

function markdownEscape(value) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim();
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function postDate(post) {
  const value = firstDefined(
    post.postedAt?.date,
    post.postedAt?.timestamp ? new Date(post.postedAt.timestamp).toISOString() : null,
    post.date,
    post.createdAt,
  );
  return value ?? "Not available";
}

function postText(post) {
  return markdownEscape(firstDefined(post.content, post.text, post.postText, post.commentary, ""));
}

function postUrl(post) {
  return firstDefined(post.linkedinUrl, post.url, post.postUrl, post.socialContent?.shareUrl, "Not available");
}

function engagement(post) {
  const engagementData = post.engagement ?? {};
  return {
    likes: firstDefined(engagementData.likes, engagementData.reactionsCount, post.likes, post.likesCount, "Not available"),
    comments: firstDefined(engagementData.comments, engagementData.commentsCount, post.commentsCount, "Not available"),
    reposts: firstDefined(engagementData.shares, engagementData.reposts, engagementData.repostsCount, post.shares, post.reposts, "Not available"),
  };
}

function toMarkdown(post, profileUrl, index) {
  const counts = engagement(post);
  const body = postText(post) || "Not available";

  return `# LinkedIn Post ${String(index + 1).padStart(2, "0")}

- Profile: ${profileUrl}
- Post date: ${postDate(post)}
- Likes: ${counts.likes}
- Comments: ${counts.comments}
- Reposts: ${counts.reposts}
- Original post URL: ${postUrl(post)}

## Full Post Text

${body}
`;
}

async function runActor(profileUrl) {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("APIFY_TOKEN is not set in this shell environment.");
  }

  const input = {
    authorUrls: [profileUrl],
    maxPosts: POSTS_PER_PROFILE,
    sortBy: "date",
    contentType: "all",
    scrapeReactions: false,
    scrapeComments: false,
  };

  const endpoint = new URL(`https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items`);
  endpoint.searchParams.set("token", token);
  endpoint.searchParams.set("timeout", "180");
  endpoint.searchParams.set("memory", "1024");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Apify request failed with HTTP ${response.status}: ${text.slice(0, 500)}`);
  }

  const items = JSON.parse(text);
  if (!Array.isArray(items)) {
    throw new Error(`Apify returned an unexpected response: ${text.slice(0, 500)}`);
  }

  return items.filter((item) => item?.type === undefined || item.type === "post").slice(0, POSTS_PER_PROFILE);
}

async function writeProfile(profileUrl, posts) {
  const slug = slugFromLinkedInUrl(profileUrl);
  const profileDir = path.join(OUTPUT_ROOT, slug);
  await fs.mkdir(profileDir, { recursive: true });

  const existing = await fs.readdir(profileDir).catch(() => []);
  await Promise.all(
    existing
      .filter((file) => /^post-\d+\.md$/i.test(file))
      .map((file) => fs.unlink(path.join(profileDir, file))),
  );

  await Promise.all(
    posts.map((post, index) =>
      fs.writeFile(path.join(profileDir, `post-${String(index + 1).padStart(2, "0")}.md`), toMarkdown(post, profileUrl, index)),
    ),
  );
}

async function main() {
  const mode = process.argv.includes("--full") ? "full" : "test";
  const selectedProfiles = mode === "full" ? profiles : [profiles[0]];
  const failures = [];
  const successes = [];

  await fs.mkdir(OUTPUT_ROOT, { recursive: true });

  for (const profileUrl of selectedProfiles) {
    const slug = slugFromLinkedInUrl(profileUrl);
    try {
      console.log(`Scraping ${slug}...`);
      const posts = await runActor(profileUrl);
      if (posts.length === 0) {
        throw new Error("No posts returned.");
      }

      await writeProfile(profileUrl, posts);
      successes.push({ profileUrl, slug, posts: posts.length });
      console.log(`Wrote ${posts.length} posts for ${slug}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push({ profileUrl, slug, error: message });
      console.error(`Failed ${slug}: ${message}`);
    }
  }

  await fs.writeFile(
    path.join(OUTPUT_ROOT, "failures.json"),
    `${JSON.stringify({ mode, generatedAt: new Date().toISOString(), failures }, null, 2)}\n`,
  );

  console.log(JSON.stringify({ mode, successes, failures }, null, 2));

  if (successes.length === 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
