using Tily.Host;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class HostLoopTests : IDisposable
{
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan ShortDelay = TimeSpan.FromMilliseconds(20);
    private static readonly TimeSpan LongDelay = TimeSpan.FromMilliseconds(300);

    private readonly List<Exception> _errors = [];
    private readonly HostLoop _loop;
    private readonly Thread _thread;

    public HostLoopTests()
    {
        _loop = new HostLoop(exception =>
        {
            lock (_errors)
            {
                _errors.Add(exception);
            }
        });
        _thread = new Thread(_loop.Run) { IsBackground = true };
    }

    [Fact]
    public void TryEnqueue_WhenLoopStopped_ThenRefusesWork()
    {
        _loop.Stop();

        var accepted = _loop.TryEnqueue(() => { });

        Assert.False(accepted);
    }

    [Fact]
    public void Run_WhenStoppedWithQueuedWork_ThenRunsItInOrderBeforeReturning()
    {
        var order = new List<int>();
        _loop.TryEnqueue(() => order.Add(1));
        _loop.TryEnqueue(() => order.Add(2));
        _loop.Stop();

        _thread.Start();

        Assert.True(_thread.Join(Timeout));
        Assert.Equal([1, 2], order);
    }

    [Fact]
    public async Task Run_WhenWorkThrows_ThenReportsErrorAndKeepsRunning()
    {
        var after = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        _thread.Start();

        _loop.TryEnqueue(() => throw new InvalidOperationException("échec"));
        _loop.TryEnqueue(after.SetResult);
        await after.Task.WaitAsync(Timeout, TestContext.Current.CancellationToken);

        Assert.Equal("échec", Assert.Single(_errors).Message);
    }

    [Fact]
    public async Task Schedule_WhenDelayElapses_ThenRunsWorkOnLoopThread()
    {
        var ranOn = new TaskCompletionSource<int>(TaskCreationOptions.RunContinuationsAsynchronously);
        _thread.Start();

        _loop.Schedule(ShortDelay, () => ranOn.SetResult(Environment.CurrentManagedThreadId));

        Assert.Equal(_thread.ManagedThreadId, await ranOn.Task.WaitAsync(Timeout, TestContext.Current.CancellationToken));
    }

    [Fact]
    public async Task Schedule_WhenCancelledBeforeDelay_ThenWorkNeverRuns()
    {
        var ran = false;
        _thread.Start();
        var scheduled = _loop.Schedule(LongDelay, () => ran = true);

        scheduled.Dispose();
        await Task.Delay(LongDelay * 2, TestContext.Current.CancellationToken);

        Assert.False(ran);
    }

    [Fact]
    public async Task Dispose_WhenWorkScheduled_ThenWorkNeverRuns()
    {
        var ran = false;
        _loop.Schedule(LongDelay, () => ran = true);

        _loop.Dispose();
        await Task.Delay(LongDelay * 2, TestContext.Current.CancellationToken);

        Assert.False(ran);
    }

    [Fact]
    public async Task Run_WhenAwaitResumes_ThenContinuationRunsOnLoopThread()
    {
        var resumedOn = new TaskCompletionSource<int>(TaskCreationOptions.RunContinuationsAsynchronously);
        _thread.Start();

        _loop.TryEnqueue(() => _ = ResumeAfterDelayAsync(resumedOn));

        Assert.Equal(_thread.ManagedThreadId, await resumedOn.Task.WaitAsync(Timeout, TestContext.Current.CancellationToken));
    }

    private static async Task ResumeAfterDelayAsync(TaskCompletionSource<int> resumedOn)
    {
        await Task.Delay(ShortDelay, TestContext.Current.CancellationToken);
        resumedOn.SetResult(Environment.CurrentManagedThreadId);
    }

    public void Dispose()
    {
        _loop.Stop();
        if (_thread.IsAlive)
        {
            _thread.Join(Timeout);
        }

        _loop.Dispose();
    }
}
