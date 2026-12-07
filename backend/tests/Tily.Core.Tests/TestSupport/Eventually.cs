using System.Diagnostics;

namespace Tily.Core.Tests.TestSupport;

public static class Eventually
{
    public const string TimeoutMessage = "Condition non remplie dans le délai imparti.";
    private static readonly TimeSpan PollDelay = TimeSpan.FromMilliseconds(100);

    public static async Task UntilAsync(Func<bool> condition, TimeSpan timeout)
    {
        var clock = Stopwatch.StartNew();
        while (!condition())
        {
            if (clock.Elapsed > timeout)
            {
                throw new TimeoutException(TimeoutMessage);
            }

            await Task.Delay(PollDelay);
        }
    }

    public static async Task<bool> HoldsWithinAsync(Func<bool> condition, TimeSpan timeout)
    {
        try
        {
            await UntilAsync(condition, timeout);
            return true;
        }
        catch (TimeoutException)
        {
            return false;
        }
    }

    public static T Until<T>(Func<T?> probe, TimeSpan timeout, string failure) where T : class
    {
        var clock = Stopwatch.StartNew();
        while (clock.Elapsed < timeout)
        {
            if (probe() is { } value)
            {
                return value;
            }

            Thread.Sleep(PollDelay);
        }

        throw new TimeoutException(failure);
    }
}
