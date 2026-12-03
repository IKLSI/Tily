using Tily.Core.Activity;
using Xunit;

namespace Tily.Core.Tests.Activity;

public sealed class MacProcessProbeTests
{
    [Fact]
    public void Counters_WhenCurrentProcess_ThenReportsResidentMemory()
    {
        var counters = new MacProcessProbe().Counters(Environment.ProcessId);

        Assert.True(counters!.ResidentBytes > 1024 * 1024, "La mémoire résidente du processus courant doit dépasser 1 Mo.");
    }

    [Fact]
    public void Counters_WhenCurrentProcess_ThenReportsCpuTime()
    {
        var counters = new MacProcessProbe().Counters(Environment.ProcessId);

        Assert.True(counters!.CpuTime > TimeSpan.Zero, "Le temps CPU du processus courant doit être positif.");
    }

    [Fact]
    public void Counters_WhenProcessBurnsCpu_ThenCpuTimeGrowsLikeWallTime()
    {
        var probe = new MacProcessProbe();
        var before = probe.Counters(Environment.ProcessId)!.CpuTime;
        var burn = System.Diagnostics.Stopwatch.StartNew();
        while (burn.ElapsedMilliseconds < 500)
        {
        }

        var grown = probe.Counters(Environment.ProcessId)!.CpuTime - before;

        Assert.InRange(grown.TotalMilliseconds, 400, 800);
    }

    [Fact]
    public void Counters_WhenProcessDoesNotExist_ThenReturnsNull()
    {
        var counters = new MacProcessProbe().Counters(int.MaxValue);

        Assert.Null(counters);
    }
}
