using Tily.Core.Files;
using Tily.Core.Git;
using Tily.Core.Tests.Git;
using Tily.Core.Tests.TestSupport;
using Xunit;

namespace Tily.Core.Tests.Files;

public sealed class ProjectSearchTests : IDisposable
{
    private static readonly ProjectSearchOptionsModel Insensitive = new(false, false, false);

    private readonly GitSandbox _sandbox = new();
    private readonly TemporaryDirectory _folder = new("tily-recherche", create: true);

    [MacFact]
    public void Search_WhenRepository_ThenFindsTrackedAndUntrackedWithoutIgnored()
    {
        _sandbox.Commit("initial", (".gitignore", "ignoré.log\n"), ("src/a.ts", "premier\nCherche ici\n"));
        _sandbox.Write("nouveau.txt", "cherche aussi");
        _sandbox.Write("ignoré.log", "cherche log");

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, "cherche", Insensitive);

        Assert.Equal(
            [("nouveau.txt", 1, 1), ("src/a.ts", 2, 1)],
            result.Matches.Select(match => (match.Path.Replace(Path.DirectorySeparatorChar, '/'), match.Line, match.Column)).Order().ToArray());
        Assert.False(result.Truncated);
    }

    [MacFact]
    public void Search_WhenCaseSensitiveAndWholeWord_ThenFiltersMatches()
    {
        _sandbox.Commit("initial", ("a.txt", "Mot motif\nmot\n"));

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, "mot", new ProjectSearchOptionsModel(true, true, false));

        Assert.Equal([2], result.Matches.Select(match => match.Line));
    }

    [MacFact]
    public void Search_WhenRegex_ThenMatchesPatternAndGivesColumn()
    {
        _sandbox.Commit("initial", ("a.txt", "x = 42;\n"));

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, "[0-9]+", new ProjectSearchOptionsModel(false, false, true));

        var match = Assert.Single(result.Matches);
        Assert.Equal((1, 5), (match.Line, match.Column));
    }

    [MacFact]
    public void Search_WhenRegexInRepository_ThenUsesSameSyntaxAsOutsideAndSkipsIgnored()
    {
        _sandbox.Commit("initial", (".gitignore", "ignoré.log\n"), ("a.txt", "abc 123\n"));
        _sandbox.Write("ignoré.log", "999");

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, @"\d+", new ProjectSearchOptionsModel(false, false, true));

        var match = Assert.Single(result.Matches);
        Assert.Equal(("a.txt", 1, 5), (match.Path, match.Line, match.Column));
    }

    [MacFact]
    public void Search_WhenNoMatch_ThenEmpty()
    {
        _sandbox.Commit("initial", ("a.txt", "rien"));

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, "absent", Insensitive);

        Assert.Empty(result.Matches);
    }

    [MacFact]
    public void Search_WhenBinaryFile_ThenIgnored()
    {
        _sandbox.Commit("initial", ("a.txt", "motif"));
        File.WriteAllBytes(Path.Combine(_sandbox.Work, "b.bin"), [109, 111, 116, 105, 102, 0, 1]);

        var result = ProjectSearch.Search(_sandbox.Runner, _sandbox.Work, "motif", Insensitive);

        Assert.Equal(["a.txt"], result.Matches.Select(match => match.Path));
    }

    [MacFact]
    public void Search_WhenNotRepository_ThenScansDisk()
    {
        File.WriteAllText(Path.Combine(_folder.Path, "a.txt"), "un\ndeux MOTIF\n");
        Directory.CreateDirectory(Path.Combine(_folder.Path, "node_modules"));
        File.WriteAllText(Path.Combine(_folder.Path, "node_modules", "b.txt"), "motif");

        var result = ProjectSearch.Search(_sandbox.Runner, _folder.Path, "motif", Insensitive);

        var match = Assert.Single(result.Matches);
        Assert.Equal(("a.txt", 2, 6), (match.Path, match.Line, match.Column));
    }

    [MacFact]
    public void Search_WhenInvalidRegex_ThenThrowsFrenchMessage()
    {
        var error = Assert.Throws<InvalidOperationException>(() => ProjectSearch.Search(_sandbox.Runner, _folder.Path, "(", new ProjectSearchOptionsModel(false, false, true)));

        Assert.Equal("Expression régulière invalide.", error.Message);
    }

    [MacFact]
    public void Search_WhenEmptyQuery_ThenThrows()
    {
        Assert.Throws<InvalidOperationException>(() => ProjectSearch.Search(_sandbox.Runner, _folder.Path, string.Empty, Insensitive));
    }

    public void Dispose()
    {
        _sandbox.Dispose();
        _folder.Dispose();
    }
}
