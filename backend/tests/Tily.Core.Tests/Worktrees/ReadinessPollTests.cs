using System.Diagnostics;
using Tily.Core.Worktrees;
using Xunit;

namespace Tily.Core.Tests.Worktrees;

public sealed class ReadinessPollTests
{
    private const int ReadyOnAttempt = 3;
    private static readonly TimeSpan Limit = TimeSpan.FromMilliseconds(300);
    private static readonly TimeSpan LongLimit = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan Interval = TimeSpan.FromMilliseconds(10);
    private static readonly TimeSpan Tolerance = TimeSpan.FromSeconds(1);

    [Fact]
    public void Until_WhenProbeSucceedsOnThirdAttempt_ThenReturnsTrueAtOnce()
    {
        var attempts = 0;
        var clock = Stopwatch.StartNew();

        var ready = ReadinessPoll.Until(() => ++attempts == ReadyOnAttempt, LongLimit, Interval);

        Assert.Equal((true, ReadyOnAttempt), (ready, attempts));
        Assert.True(clock.Elapsed < Tolerance);
    }

    [Fact]
    public void Until_WhenProbeNeverSucceeds_ThenReturnsFalseWithinLimit()
    {
        var clock = Stopwatch.StartNew();

        var ready = ReadinessPoll.Until(() => false, Limit, Interval);

        Assert.False(ready);
        Assert.InRange(clock.Elapsed, Limit, Limit + Tolerance);
    }
}
