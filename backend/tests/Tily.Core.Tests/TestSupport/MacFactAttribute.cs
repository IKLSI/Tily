using Xunit;

namespace Tily.Core.Tests.TestSupport;

public sealed class MacFactAttribute : FactAttribute
{
    public const string SkipReason = "Réservé à macOS : PTY, libproc, chemins POSIX, modes de fichier Unix ou outils installés sur un Mac.";

    public MacFactAttribute()
    {
        if (!OperatingSystem.IsMacOS())
        {
            Skip = SkipReason;
        }
    }
}
