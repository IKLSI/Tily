using Tily.Core.Updates;
using Xunit;

namespace Tily.Core.Tests.Updates;

public sealed class ReleaseHistoryTests
{
    private static ReleaseHistoryModel Entry(string version) => new(version, null, string.Empty, []);

    [Fact]
    public void Since_WhenSeveralReleasesPublished_ThenKeepsThoseAfterCurrentUpToLatestNewestFirst()
    {
        var history = new[] { Entry("2.10.0"), Entry("2.5.0"), Entry("2.6.0"), Entry("2.9.0"), Entry("2.7.0"), Entry("2.8.0") };

        var since = ReleaseHistory.Since(history, "2.6.0", "2.9.0");

        Assert.Equal(["2.9.0", "2.8.0", "2.7.0"], since.Select(entry => entry.Version));
    }

    [Fact]
    public void Since_WhenCurrentVersionUnreadable_ThenReturnsNothing()
    {
        var history = new[] { Entry("1.4.0"), Entry("1.3.0") };

        var since = ReleaseHistory.Since(history, string.Empty, "1.4.0");

        Assert.Empty(since);
    }
}
