using Tily.Core.Updates;

namespace Tily.Host.Bridge;

public sealed class ReleaseHistoryCache(UpdateClient client)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);

    private readonly object _gate = new();
    private IReadOnlyList<ReleaseHistoryModel>? _history;
    private DateTimeOffset _fetchedAt;

    public async Task<IReadOnlyList<ReleaseHistoryModel>> GetAsync(bool refresh)
    {
        lock (_gate)
        {
            if (!refresh && _history is not null && DateTimeOffset.UtcNow - _fetchedAt < Lifetime)
            {
                return _history;
            }
        }

        var history = await client.HistoryAsync(CancellationToken.None);
        lock (_gate)
        {
            _history = history;
            _fetchedAt = DateTimeOffset.UtcNow;
        }

        return history;
    }
}
