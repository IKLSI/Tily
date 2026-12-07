using Tily.Core.Activity;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Activity;

public sealed class MacProcessProbeTests
{
    [MacFact]
    public void Counters_WhenCurrentProcess_ThenReportsPhysicalFootprint()
    {
        var counters = new MacProcessProbe().Counters(Environment.ProcessId);

        Assert.True(counters!.PhysicalFootprintBytes > 1024 * 1024, "L'empreinte mémoire du processus courant doit dépasser 1 Mo.");
    }

    [MacFact]
    public void Counters_WhenCurrentProcess_ThenReportsCpuTime()
    {
        var counters = new MacProcessProbe().Counters(Environment.ProcessId);

        Assert.True(counters!.CpuTime > TimeSpan.Zero, "Le temps CPU du processus courant doit être positif.");
    }

    [MacFact]
    public void Counters_WhenProcessBurnsCpu_ThenCpuTimeGrowsAtLeastLikeWallTime()
    {
        var probe = new MacProcessProbe();
        var before = probe.Counters(Environment.ProcessId)!.CpuTime;
        var burn = System.Diagnostics.Stopwatch.StartNew();
        while (burn.ElapsedMilliseconds < 500)
        {
        }

        var grown = probe.Counters(Environment.ProcessId)!.CpuTime - before;

        Assert.True(grown.TotalMilliseconds >= 400, "Le temps CPU doit croître au moins comme le temps écoulé d'une boucle active.");
    }

    [MacFact]
    public void Counters_WhenProcessDoesNotExist_ThenReturnsNull()
    {
        var counters = new MacProcessProbe().Counters(int.MaxValue);

        Assert.Null(counters);
    }
}
