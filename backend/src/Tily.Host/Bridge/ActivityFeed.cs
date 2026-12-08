using System.ComponentModel;
using Tily.Core.Activity;
using Tily.Core.Terminal;

namespace Tily.Host.Bridge;

public sealed class ActivityFeed : IDisposable
{
    private static readonly TimeSpan SampleInterval = TimeSpan.FromSeconds(2);

    private readonly TerminalManager _terminals;
    private readonly Action<IBridgeMessage> _post;
    private readonly ProcessUsageSampler _sampler = new(new MacProcessProbe());
    private readonly object _gate = new();
    private readonly Timer _timer;
    private bool _watching;
    private bool _sampling;
    private bool _disposed;

    public ActivityFeed(TerminalManager terminals, Action<IBridgeMessage> post)
    {
        _terminals = terminals;
        _post = post;
        _timer = new Timer(_ => Sample(), null, Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
    }

    public void Handle(BridgeCommandModel command)
    {
        if (command.Type != "activity.watch")
        {
            throw command.Unknown();
        }

        lock (_gate)
        {
            if (!_disposed)
            {
                _watching = command.Active;
                _timer.Change(command.Active ? TimeSpan.Zero : Timeout.InfiniteTimeSpan, Timeout.InfiniteTimeSpan);
            }
        }
    }

    private void Sample()
    {
        lock (_gate)
        {
            if (_disposed || !_watching || _sampling)
            {
                return;
            }

            _sampling = true;
        }

        ActivityStateMessage? state = null;
        try
        {
            var activity = _sampler.Sample(_terminals.PaneProcessIds, Environment.ProcessId);
            state = new ActivityStateMessage(activity.Panes, activity.Host);
        }
        catch (Exception exception) when (exception is Win32Exception or InvalidOperationException or ObjectDisposedException)
        {
        }
        finally
        {
            lock (_gate)
            {
                _sampling = false;
                if (_watching && !_disposed)
                {
                    _timer.Change(SampleInterval, Timeout.InfiniteTimeSpan);
                }
            }
        }

        if (state is not null)
        {
            _post(state);
        }
    }

    public void Dispose()
    {
        lock (_gate)
        {
            _disposed = true;
        }

        _timer.Dispose();
    }
}
