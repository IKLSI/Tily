using System.Text.Json;
using System.Text.Json.Serialization.Metadata;

namespace Tily.Core.Json;

public static class JsonTypeInfos
{
    public static JsonTypeInfo<T> TypeInfo<T>(this JsonSerializerOptions options) => (JsonTypeInfo<T>)options.GetTypeInfo(typeof(T));
}
