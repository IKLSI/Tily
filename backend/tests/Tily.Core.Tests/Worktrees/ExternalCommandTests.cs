using Tily.Core.Worktrees;
using Xunit;

namespace Tily.Core.Tests.Worktrees;

public sealed class ExternalCommandTests
{
    [Fact]
    public void DurationText_WhenQuickTimeout_ThenSpeaksInSeconds()
    {
        var text = ExternalCommand.DurationText(ExternalCommand.QuickTimeout);

        Assert.Equal("15 secondes", text);
    }

    [Fact]
    public void DurationText_WhenLongTimeout_ThenSpeaksInMinutes()
    {
        var text = ExternalCommand.DurationText(ExternalCommand.LongTimeout);

        Assert.Equal("10 minutes", text);
    }
}
