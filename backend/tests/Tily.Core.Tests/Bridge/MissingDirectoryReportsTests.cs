using Tily.Core.Context;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class MissingDirectoryReportsTests
{
    private static readonly MissingDirectoryModel Gone = new("pane-1", "/projets/supprimé", "/projets");

    private readonly MissingDirectoryReports _reports = new();

    [Fact]
    public void Fresh_WhenAlreadyReported_ThenSkipsIt()
    {
        _reports.Fresh([Gone]);

        var fresh = _reports.Fresh([Gone]);

        Assert.Empty(fresh);
    }

    [Fact]
    public void Fresh_WhenFolderCameBackThenVanishedAgain_ThenReportsAgain()
    {
        _reports.Fresh([Gone]);
        _reports.Fresh([]);

        var fresh = _reports.Fresh([Gone]);

        Assert.Equal([Gone], fresh);
    }

    [Fact]
    public void Fresh_WhenPaneMovedToAnotherMissingFolder_ThenReportsIt()
    {
        _reports.Fresh([Gone]);
        var moved = Gone with { Path = "/projets/autre" };

        var fresh = _reports.Fresh([moved]);

        Assert.Equal([moved], fresh);
    }

    [Fact]
    public void Fresh_WhenPaneForgotten_ThenReportsAgain()
    {
        _reports.Fresh([Gone]);
        _reports.Forget(Gone.PaneId);

        var fresh = _reports.Fresh([Gone]);

        Assert.Equal([Gone], fresh);
    }
}
