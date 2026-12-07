using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class BackgroundQueueTests : IDisposable
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan ShortTimeout = TimeSpan.FromMilliseconds(50);
    private static readonly TimeSpan WorkDuration = TimeSpan.FromMilliseconds(20);

    private readonly List<Exception> _errors = [];
    private readonly ManualResetEventSlim _gate = new(false);
    private readonly BackgroundQueue _queue;

    public BackgroundQueueTests() => _queue = new BackgroundQueue(_errors.Add);

    [Fact]
    public void Drain_WhenWorkQueued_ThenWaitsForAllInOrder()
    {
        var order = new List<int>();
        foreach (var step in new[] { 1, 2, 3 })
        {
            _queue.Enqueue(() =>
            {
                Thread.Sleep(WorkDuration);
                order.Add(step);
            });
        }

        var drained = _queue.Drain(Timeout);

        Assert.True(drained);
        Assert.Equal([1, 2, 3], order);
    }

    [Fact]
    public void Drain_WhenNothingQueued_ThenReturnsAtOnce()
    {
        var drained = _queue.Drain(ShortTimeout);

        Assert.True(drained);
    }

    [Fact]
    public void Drain_WhenWorkOutlastsTimeout_ThenReturnsFalse()
    {
        _queue.Enqueue(() => _gate.Wait(Timeout));

        var drained = _queue.Drain(ShortTimeout);

        Assert.False(drained);
    }

    [Fact]
    public void Drain_WhenWorkEnqueuesMoreWork_ThenWaitsForTheNewWorkToo()
    {
        var done = false;
        _queue.Enqueue(() =>
        {
            Thread.Sleep(WorkDuration);
            _queue.Enqueue(() =>
            {
                Thread.Sleep(WorkDuration);
                done = true;
            });
        });

        var drained = _queue.Drain(Timeout);

        Assert.True(drained);
        Assert.True(done);
    }

    [Fact]
    public void Enqueue_WhenWorkThrows_ThenReportsErrorAndRunsNextWork()
    {
        var next = false;
        _queue.Enqueue(() => throw new InvalidOperationException("échec"));
        _queue.Enqueue(() => next = true);

        _queue.Drain(Timeout);

        Assert.True(next);
        Assert.Equal("échec", Assert.Single(_errors).Message);
    }

    public void Dispose()
    {
        _gate.Set();
        _queue.Drain(Timeout);
        _gate.Dispose();
    }
}
