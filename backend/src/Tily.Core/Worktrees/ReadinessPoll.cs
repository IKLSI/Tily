using System.Diagnostics;

namespace Tily.Core.Worktrees;

public static class ReadinessPoll
{
    public static bool Until(Func<bool> probe, TimeSpan limit, TimeSpan interval)
    {
        var clock = Stopwatch.StartNew();
        while (true)
        {
            if (probe())
            {
                return true;
            }

            var remaining = limit - clock.Elapsed;
            if (remaining <= TimeSpan.Zero)
            {
                return false;
            }

            Thread.Sleep(remaining < interval ? remaining : interval);
        }
    }
}
