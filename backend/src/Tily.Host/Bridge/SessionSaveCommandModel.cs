using Tily.Core.Session;

namespace Tily.Host.Bridge;

public sealed class SessionSaveCommandModel
{
    public SessionModel? Session { get; init; }
}
