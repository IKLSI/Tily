using System.Diagnostics;
using Tily.Core.Git;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class GitStatusShareTests
{
    private static readonly GitStatusModel Clean = new(new GitHeadModel("main", null, false, true, null, 0, 0), [], [], [], 0, 0);

    private readonly GitStatusShare _share = new();
    private int _reads;

    [Fact]
    public void Read_WhenLastReadStartedAfterTheChange_ThenReusesIt()
    {
        var changedAt = Stopwatch.GetTimestamp();
        var first = _share.Read(ReadStatus, changedAt);

        var second = _share.Read(ReadStatus, changedAt);

        Assert.Same(first, second);
        Assert.Equal(1, _reads);
    }

    [Fact]
    public void Read_WhenChangeFollowsTheLastRead_ThenReadsAgain()
    {
        _share.Read(ReadStatus, Stopwatch.GetTimestamp());

        _share.Read(ReadStatus, Stopwatch.GetTimestamp());

        Assert.Equal(2, _reads);
    }

    [Fact]
    public void Read_WhenFreshReadRequired_ThenNeverReuses()
    {
        _share.Read(ReadStatus, long.MaxValue);

        _share.Read(ReadStatus, long.MaxValue);

        Assert.Equal(2, _reads);
    }

    private GitStatusModel ReadStatus()
    {
        _reads++;
        Thread.Sleep(1);
        return Clean;
    }
}
