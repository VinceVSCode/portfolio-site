// Eleventy configuration. Eleventy reads this file before every build and
// uses it to decide where pages come from, which helper functions templates
// can call, and where the built site is written.
import { createHash } from "node:crypto";
import { readFileSync, rmSync } from "node:fs";

// Inline script for 404.html. It is inlined because a 404 page can be served
// at any URL depth, where a relative <script src> would not resolve.
// Its hash is added to that page's Content-Security-Policy.
const notFoundScript = readFileSync("src/_includes/not-found.js", "utf8")
  .replace(/\r\n/g, "\n")
  .trim();
const notFoundScriptHash =
  "sha256-" + createHash("sha256").update(notFoundScript).digest("base64");

// Used by the isPlaceholder filter. Treats empty, missing and "[...]" values
// (the template text the owner has not replaced yet) as not filled in.
const isPlaceholder = (value) =>
  typeof value !== "string" || value.trim() === "" || value.trim().startsWith("[");

// Eleventy calls this function with its config object. Everything registered
// here (copies, hooks, globals, filters) is available to the whole build.
export default function (eleventyConfig) {
  // Static files copied as they are into _site/ (no processing).
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("demos");
  eleventyConfig.addPassthroughCopy(".nojekyll"); // stops GitHub Pages running Jekyll

  // Demos marked "hidden" in data/demos.json are not published. Their folder is
  // copied by the passthrough above, so it is deleted again after the build.
  eleventyConfig.on("eleventy.after", ({ directories }) => {
    for (const demo of JSON.parse(readFileSync("data/demos.json", "utf8"))) {
      if (demo.hidden) {
        rmSync(`${directories.output}demos/${demo.slug}`, { recursive: true, force: true });
      }
    }
  });

  // Global values available to every template as variables.
  // PREVIEW=1 marks pull request preview builds (adds noindex, FR-8).
  eleventyConfig.addGlobalData("isPreview", process.env.PREVIEW === "1");
  // The 404 page's inline script and its hash, used by base.njk for the CSP.
  eleventyConfig.addGlobalData("notFoundScript", notFoundScript);
  eleventyConfig.addGlobalData("notFoundScriptHash", notFoundScriptHash);

  // Relative prefix from a page to the site root, so the site works at a
  // domain root, at a GitHub Pages sub-path, and in a preview sub-folder.
  // Example: "/projects/" -> "../", "/" -> "./".
  eleventyConfig.addFilter("rootPath", (url) => {
    const segments = String(url).split("/").filter(Boolean);
    if (!String(url).endsWith("/")) segments.pop();
    return segments.length ? "../".repeat(segments.length) : "./";
  });

  // True for values the owner has not filled in yet, such as "[EMAIL ADDRESS]".
  eleventyConfig.addFilter("isPlaceholder", isPlaceholder);

  // Entries the owner has not hidden (projects and demos).
  eleventyConfig.addFilter("visible", (list) => (list || []).filter((item) => !item.hidden));

  // Returns the item in a list whose slug matches, e.g. one project by its slug.
  eleventyConfig.addFilter("findBySlug", (list, slug) =>
    (list || []).find((item) => item.slug === slug)
  );

  // Technologies of one project, matched by the technology filter buttons.
  eleventyConfig.addFilter("projectTerms", (project) => project.tags || []);

  // Unique technologies, for the technology filter buttons.
  eleventyConfig.addFilter("filterTerms", (projects) => {
    const terms = new Set();
    for (const project of projects || []) {
      for (const tag of project.tags || []) terms.add(tag);
    }
    return [...terms].sort((a, b) => a.localeCompare(b));
  });

  // Unique tracks (categories), for the track filter buttons (FR-11).
  eleventyConfig.addFilter("trackTerms", (projects) =>
    [...new Set((projects || []).map((project) => project.category).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b)
    )
  );

  // Technologies used by the given projects, split into the groups of
  // data/tag-groups.json, for the two-pane technology menu on the projects
  // page. Groups with no technology in use are left out; technologies that no
  // group lists go into a final "Other" group.
  const tagGroups = JSON.parse(readFileSync("data/tag-groups.json", "utf8"));
  eleventyConfig.addFilter("tagGroups", (projects) => {
    const used = new Set();
    for (const project of projects || []) {
      for (const tag of project.tags || []) used.add(tag);
    }
    const byName = (a, b) => a.localeCompare(b);
    const groups = [];
    const listed = new Set();
    for (const [name, tags] of Object.entries(tagGroups)) {
      for (const tag of tags) listed.add(tag);
      const inUse = tags.filter((tag) => used.has(tag)).sort(byName);
      if (inUse.length) groups.push({ name, tags: inUse });
    }
    const other = [...used].filter((tag) => !listed.has(tag)).sort(byName);
    if (other.length) groups.push({ name: "Other", tags: other });
    return groups;
  });

  // Every technology in use with its group name, A to Z: the options of the
  // technology menu. Each option remembers its group so the left pane can filter.
  eleventyConfig.addFilter("tagOptions", (projects) =>
    eleventyConfig.getFilter("tagGroups")(projects)
      .flatMap((group) => group.tags.map((tag) => ({ tag, group: group.name })))
      .sort((a, b) => a.tag.localeCompare(b.tag))
  );

  // Folder settings. Source lives in "." and the built site goes to _site/.
  // Page files ending in .njk or .md are picked up as pages. Nunjucks runs on
  // .njk files, so {{ }} there is processed; Markdown bodies are not run through
  // Nunjucks (markdownTemplateEngine is false).
  return {
    dir: {
      input: ".",
      includes: "src/_includes",
      data: "data",
      output: "_site",
    },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}
