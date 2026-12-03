using Tily.Core.Activity;
using Tily.Core.Terminal;
using Xunit;

namespace Tily.Core.Tests.Activity;

public sealed class ProcessUsageSamplerTests
{
    private const uint NoTerminal = 0xFFFFFFFF;
    private const long TenMegabytes = 10 * 1048576;

    private static readonly IReadOnlyDictionary<string, IReadOnlyList<int>> Panes = new Dictionary<string, IReadOnlyList<int>> { ["pane"] = [10] };

    private sealed class FakeProbe : IProcessProbe
    {
        public Dictionary<int, ProcessCountersModel> CountersByProcess { get; } = [];

        public IReadOnlyList<ProcessEntryModel> Snapshot() => [new(10, 1, NoTerminal, "zsh"), new(1, 0, NoTerminal, "Tily")];

        public ProcessCountersModel? Counters(int processId) => CountersByProcess.GetValueOrDefault(processId);
    }

    private static ProcessUsageModel SecondSample(TimeSpan cpuTime)
    {
        var probe = new FakeProbe();
        var now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var sampler = new ProcessUsageSampler(probe, () => now);
        probe.CountersByProcess[10] = new ProcessCountersModel(TimeSpan.Zero, TenMegabytes);
        sampler.Sample(_ => Panes, 1);
        now += TimeSpan.FromSeconds(2);
        probe.CountersByProcess[10] = new ProcessCountersModel(cpuTime, TenMegabytes);

        return sampler.Sample(_ => Panes, 1).Panes.Single().Processes.Single();
    }

    [Fact]
    public void Sample_WhenCpuTimeGrows_ThenReportsPercentageOfOneCore()
    {
        var process = SecondSample(TimeSpan.FromSeconds(1));

        Assert.Equal(50, process.Cpu);
    }

    [Fact]
    public void Sample_WhenResidentBytesKnown_ThenReportsMegabytes()
    {
        var process = SecondSample(TimeSpan.FromSeconds(1));

        Assert.Equal(10, process.Ram);
    }

    [Fact]
    public void Sample_WhenProcessHasNoCounters_ThenSkipsIt()
    {
        var sampler = new ProcessUsageSampler(new FakeProbe());

        var activity = sampler.Sample(_ => Panes, 1);

        Assert.Empty(activity.Panes);
    }
}
