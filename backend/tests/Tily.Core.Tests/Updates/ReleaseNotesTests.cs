using Tily.Core.Updates;
using Xunit;

namespace Tily.Core.Tests.Updates;

public sealed class ReleaseNotesTests
{
    [Fact]
    public void Highlights_WhenNouveautesSection_ThenKeepsOnlyItsItems()
    {
        var body = "Intro.\n\n## Installation\n1. Lancer.\n\n## Nouveautés\n- Premier point.\n* Second point.\n### Détail\nSous-section gardée.\n## Suite\n- Ignoré.";

        var notes = ReleaseNotes.Highlights(body);

        Assert.Equal(["Premier point.", "Second point.", "Sous-section gardée."], notes);
    }

    [Fact]
    public void Highlights_WhenNoNouveautesSection_ThenKeepsWholeBodyWithoutHeadings()
    {
        var body = "## What's Changed\n- Fix #12\n- Fix #13";

        var notes = ReleaseNotes.Highlights(body);

        Assert.Equal(["Fix #12", "Fix #13"], notes);
    }

    [Fact]
    public void Highlights_WhenInstallationInstructionsOnly_ThenReturnsNothing()
    {
        var body = "## Installation\n\nGlisser Tily dans Applications :\n\n```bash\nxattr -cr /Applications/Tily.app\n```\n\n**Full Changelog**: https://github.com/IKLSI/Tily/compare/v3.5.0...v3.5.1";

        var notes = ReleaseNotes.Highlights(body);

        Assert.Empty(notes);
    }

    [Fact]
    public void Highlights_WhenNouveautesBeforeInstallation_ThenKeepsOnlyNouveautes()
    {
        var body = "## Nouveautés\n- Point un.\n- Point deux.\n\n## Installation\n\n```bash\nxattr -cr /Applications/Tily.app\n```";

        var notes = ReleaseNotes.Highlights(body);

        Assert.Equal(["Point un.", "Point deux."], notes);
    }

    [Fact]
    public void Highlights_WhenBodyMissing_ThenReturnsNothing()
    {
        var notes = ReleaseNotes.Highlights(null);

        Assert.Empty(notes);
    }

    [Fact]
    public void Sections_WhenBodyHasIntroAndHeadings_ThenKeepsEachSectionInOrder()
    {
        var body = "Intro.\n\n## Nouveautés\n- Nouveauté.\n\n## Corrections\n- Notes rétablies.";

        var sections = ReleaseNotes.Sections(body);

        Assert.Equal(
            ["|Intro.", "Nouveautés|Nouveauté.", "Corrections|Notes rétablies."],
            sections.Select(section => $"{section.Title}|{string.Join(" / ", section.Notes)}"));
    }

    [Fact]
    public void Sections_WhenInstallationSection_ThenLeavesItOut()
    {
        var body = "## Installation\n1. Ouvrir le dmg.\n\n## Nouveautés\n- Point.";

        var sections = ReleaseNotes.Sections(body);

        Assert.Equal(["Nouveautés"], sections.Select(section => section.Title));
    }

    [Fact]
    public void Sections_WhenHeadingWithoutLines_ThenLeavesItOut()
    {
        var body = "## Limites connues\n\n## Corrections\n- Point.";

        var sections = ReleaseNotes.Sections(body);

        Assert.Equal(["Corrections"], sections.Select(section => section.Title));
    }

    [Fact]
    public void Sections_WhenBodyMissing_ThenReturnsNothing()
    {
        var sections = ReleaseNotes.Sections(null);

        Assert.Empty(sections);
    }

    [Fact]
    public void Highlights_WhenCodeBlockInsideInstallationHasHashLines_ThenDoesNotEndInstallationSection()
    {
        var body = "## Installation\n```bash\n# Étape\nbrew install tily\n```\nTexte d'installation.";

        var notes = ReleaseNotes.Highlights(body);

        Assert.Empty(notes);
    }
}
