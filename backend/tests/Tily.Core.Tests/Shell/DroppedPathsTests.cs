using Tily.Core.Shell;
using Xunit;

namespace Tily.Core.Tests.Shell;

public sealed class DroppedPathsTests
{
    [Fact]
    public void Format_WhenPathNeedsNoQuoting_ThenInsertsItFollowedBySpace()
    {
        var text = DroppedPaths.Format(["/Files/notes.txt"]);

        Assert.Equal("/Files/notes.txt ", text);
    }

    [Fact]
    public void Format_WhenPathHasApostrophe_ThenClosesAndEscapesIt()
    {
        var text = DroppedPaths.Format(["/Files/l'été.png"]);

        Assert.Equal("'/Files/l'\\''été.png' ", text);
    }

    [Theory]
    [InlineData("/Files/Mes projets/notes.txt")]
    [InlineData("/Files/A B.txt")]
    [InlineData("/tmp/$HOME")]
    [InlineData("/tmp/a*b")]
    [InlineData("/tmp/(copie)")]
    [InlineData("/tmp/~notes")]
    public void Format_WhenPathHasShellSpecials_ThenQuotesItLiterally(string path)
    {
        var text = DroppedPaths.Format([path]);

        Assert.Equal($"'{path}' ", text);
    }

    [Fact]
    public void Format_WhenSeveralPaths_ThenSeparatesThemBySpaces()
    {
        var text = DroppedPaths.Format(["/tmp/a.txt", "/Files/Mes projets", "  "]);

        Assert.Equal("/tmp/a.txt '/Files/Mes projets' ", text);
    }
}
